#!/usr/bin/env node
// 从本机已登录的 QQ 音乐网页版同步「我喜欢」前 50 首到博客静态数据。
// 依赖 Node 22+ 全局 WebSocket，零第三方依赖；不保存任何登录凭据到项目仓库。
//
// 用法：
//   1) 启动独立浏览器：msedge --user-data-dir=<本仓库>/.qqmusic-profile --remote-debugging-port=9222 https://y.qq.com/
//   2) 在该窗口扫码登录 QQ 音乐
//   3) pnpm sync:qqmusic
// 可选环境变量：QM_CDP_PORT（默认 9222）、QM_LIMIT（默认 50）、QM_WAIT_LOGIN（默认 0 秒）

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.QM_CDP_PORT || 9222);
const LIMIT = Number(process.env.QM_LIMIT || 50);
const WAIT_LOGIN = Number(process.env.QM_WAIT_LOGIN || 0);
const DATA_FILE = path.join(ROOT, "src/data/qqmusic-likes.json");
const COVER_DIR = path.join(ROOT, "public/music/covers");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function httpJson(url, timeoutMs = 5000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function cdpConnect() {
  let targets;
  try {
    targets = await httpJson(`http://127.0.0.1:${PORT}/json/list`);
  } catch {
    throw new Error(
      `无法连接浏览器调试端口 ${PORT}。请先启动专用 Edge：msedge --user-data-dir=".qqmusic-profile" --remote-debugging-port=${PORT} https://y.qq.com/`,
    );
  }
  let target = targets.find((t) => t.type === "page" && /y\.qq\.com/.test(t.url));
  if (!target && !targets.some((t) => t.type === "page")) {
    await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("https://y.qq.com/")}`, { method: "PUT" });
    targets = await httpJson(`http://127.0.0.1:${PORT}/json/list`);
  }
  target = targets.find((t) => t.type === "page" && /y\.qq\.com/.test(t.url)) || targets.find((t) => t.type === "page");
  if (!target) throw new Error("调试端口上没有可用页面");

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("CDP WebSocket 连接超时")), 10000);
    ws.addEventListener("open", () => { clearTimeout(t); resolve(); }, { once: true });
    ws.addEventListener("error", (e) => { clearTimeout(t); reject(new Error("CDP WebSocket 错误: " + (e.message || "unknown"))); }, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener("message", (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.id !== undefined) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
      else p.resolve(msg.result);
      return;
    }
    const hs = listeners.get(msg.method);
    if (hs) for (const h of [...hs]) h(msg.params);
  });

  function send(method, params = {}, timeoutMs = 30000) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timeout`)); }, timeoutMs);
      pending.set(id, { method, resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  function on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    return () => listeners.get(event)?.delete(handler);
  }
  await send("Page.enable");
  await send("Runtime.enable");

  async function evaluate(expression, timeoutMs = 30000) {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      allowUnsafeEvalBlockedByCSP: true,
      userGesture: true,
    }, timeoutMs);
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error("页面执行异常: " + (d.exception?.description || d.text || "unknown"));
    }
    return r.result?.value;
  }
  async function navigate(url, waitMs = 1500) {
    const loaded = new Promise((resolve) => {
      const off = on("Page.loadEventFired", () => { off(); resolve(); });
      setTimeout(() => { off(); resolve(); }, 20000);
    });
    const r = await send("Page.navigate", { url });
    if (r.errorText) throw new Error("页面导航失败: " + r.errorText);
    await loaded;
    await sleep(waitMs);
  }
  // 在页面上下文中携带登录 Cookie 请求 QQ 音乐接口
  async function pageFetchJson(url) {
    const expr = `fetch(${JSON.stringify(url)}, { credentials: 'include' }).then(r => r.json())`;
    return await evaluate(expr, 45000);
  }
  return {
    navigate,
    evaluate,
    pageFetchJson,
    close: () => { try { ws.close(); } catch {} },
  };
}

function musicuPayload(payload) {
  return `https://u.y.qq.com/cgi-bin/musicu.fcg?data=${encodeURIComponent(JSON.stringify(payload))}`;
}

function decodeBase64Utf8(str) {
  try {
    const buf = Buffer.from(str, "base64");
    const text = buf.toString("utf8");
    if (!text.includes("\uFFFD") && /[\u4e00-\u9fa5\[\]]/.test(text)) return text;
  } catch {}
  return str;
}

async function discoverLikesPlaylist(s) {
  await s.navigate("https://y.qq.com/n/ryqq_v2/profile/create", 2000);
  let raw = await s.evaluate(`JSON.stringify([...document.querySelectorAll('a[href*="/n/ryqq_v2/playlist/"]')]
    .map(a => [(a.textContent || '').trim(), ((a.getAttribute('href') || '').match(/playlist\\/(\\d+)/) || [])[1]])
    .filter(([t, id]) => t && id && t.length < 60))`);
  let list = JSON.parse(raw || "[]");
  let likes = list.find(([title]) => /我喜欢|我喜欢的音乐|喜欢的音乐/.test(title));
  if (likes) return { id: likes[1], title: likes[0], from: "profile/create" };

  // 备选：个人主页可能把「我喜欢」放在其它位置，尝试收藏歌单页
  await s.navigate("https://y.qq.com/n/ryqq_v2/profile/like/playlist", 1800);
  raw = await s.evaluate(`JSON.stringify([...document.querySelectorAll('a[href*="/n/ryqq_v2/playlist/"]')]
    .map(a => [(a.textContent || '').trim(), ((a.getAttribute('href') || '').match(/playlist\\/(\\d+)/) || [])[1]])
    .filter(([t, id]) => t && id && t.length < 60))`);
  list = JSON.parse(raw || "[]");
  likes = list.find(([title]) => /我喜欢|我喜欢的音乐|喜欢的音乐/.test(title));
  if (likes) return { id: likes[1], title: likes[0], from: "profile/like/playlist" };

  // 最后尝试：QQ 音乐「我喜欢」歌单 ID 等于用户 uid
  const user = await s.pageFetchJson(musicuPayload({
    comm: { ct: 24, cv: 0 },
    req_0: { module: "music.userinfo.Api", method: "getUserInfo", param: {} },
  }));
  const info = user?.req_0?.data?.info || user?.req_0?.data || {};
  const uid = info.uin || info.uid || info.userid;
  if (uid) {
    const probe = await s.pageFetchJson(musicuPayload({
      comm: { ct: 24, cv: 0 },
      req_0: {
        module: "music.srfDissInfo.aiDissInfo",
        method: "uniform_get_Dissinfo",
        param: { disstid: Number(uid), enc_host_uin: "", tag: 1, userinfo: 1, song_begin: 0, song_num: 1, onlysonglist: 1 },
      },
    }));
    const dir = probe?.req_0?.data?.dirinfo;
    if (dir && /喜欢/.test(dir.title || "")) return { id: String(uid), title: dir.title, from: "uid-probe" };
  }
  return null;
}

async function fetchPlaylistSongs(s, disstid, limit) {
  const payload = {
    comm: { ct: 24, cv: 0 },
    req_0: {
      module: "music.srfDissInfo.aiDissInfo",
      method: "uniform_get_Dissinfo",
      param: { disstid: Number(disstid), enc_host_uin: "", tag: 1, userinfo: 1, song_begin: 0, song_num: limit, onlysonglist: 1 },
    },
  };
  const res = await s.pageFetchJson(musicuPayload(payload));
  const d = res?.req_0?.data;
  if (!d || !Array.isArray(d.songlist)) throw new Error("歌单接口未返回歌曲数据，请确认已登录");
  return { songlist: d.songlist, title: d.dirinfo?.title || "我喜欢" };
}

async function enrichSong(s, item) {
  const mid = item.mid || item.songmid || "";
  let albumMid = item.albummid || item.albumMid || "";
  if (!albumMid && mid) {
    try {
      const detail = await s.pageFetchJson(`https://i.y.qq.com/v8/fcg-bin/fcg_play_single_song.fcg?songmid=${encodeURIComponent(mid)}&format=json`);
      const d0 = Array.isArray(detail?.data) ? detail.data[0] : null;
      albumMid = d0?.albummid || d0?.album?.mid || "";
    } catch {}
  }
  const coverRemote = albumMid
    ? `https://y.qq.com/music/photo_new/T002R300x300M000${albumMid}.jpg?max_age=2592000`
    : "";
  let lrc = "";
  if (mid) {
    try {
      const lyric = await s.pageFetchJson(
        `https://i.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid=${encodeURIComponent(mid)}&format=json&nobase64=1`,
      );
      lrc = lyric?.lyric || "";
    } catch {}
    if (!lrc) {
      try {
        const lyric = await s.pageFetchJson(musicuPayload({
          comm: { ct: 24, cv: 0 },
          req_0: {
            module: "music.musichallSong.PlayLyricInfo",
            method: "GetPlayLyricInfo",
            param: { songMID: mid },
          },
        }));
        const raw = lyric?.req_0?.data?.lyric || lyric?.req_0?.data?.ret || "";
        if (raw) lrc = raw.trim().startsWith("[") ? raw : decodeBase64Utf8(raw);
      } catch {}
    }
  }
  return {
    mid,
    name: item.name || item.title || "未知歌曲",
    artist: (item.singer || []).map((x) => x.name).filter(Boolean).join(" / ") || "未知歌手",
    album: (item.album && (item.album.name || item.album.title)) || "",
    duration: Number(item.interval) || 0,
    coverRemote,
    lrc,
    qqLink: mid ? `https://y.qq.com/n/ryqq/songDetail/${mid}` : "",
  };
}

async function downloadCover(mid, url) {
  if (!url) return "";
  try {
    const res = await fetch(url, {
      headers: { Referer: "https://y.qq.com/", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 500) return "";
    await mkdir(COVER_DIR, { recursive: true });
    const file = path.join(COVER_DIR, `${mid}.jpg`);
    await writeFile(file, buf);
    return `/music/covers/${mid}.jpg`;
  } catch {
    return "";
  }
}

async function main() {
  const s = await cdpConnect();
  try {
    let playlist = null;
    const deadline = Date.now() + WAIT_LOGIN * 1000;
    while (true) {
      playlist = await discoverLikesPlaylist(s);
      if (playlist) break;
      if (Date.now() >= deadline) {
        throw new Error(
          "未检测到已登录的「我喜欢」歌单。请在刚打开的 Edge 窗口中扫码登录 QQ 音乐后重新运行：pnpm sync:qqmusic",
        );
      }
      console.log("等待登录 QQ 音乐…（扫码后会自动继续）");
      await sleep(3000);
    }
    console.log(`已找到歌单「${playlist.title}」(ID: ${playlist.id})`);

    const { songlist } = await fetchPlaylistSongs(s, playlist.id, LIMIT);
    const songs = [];
    for (let i = 0; i < Math.min(songlist.length, LIMIT); i++) {
      const song = await enrichSong(s, songlist[i]);
      const cover = await downloadCover(song.mid, song.coverRemote);
      songs.push({
        mid: song.mid,
        name: song.name,
        artist: song.artist,
        album: song.album,
        duration: song.duration,
        cover,
        coverRemote: song.coverRemote,
        lrc: song.lrc,
        qqLink: song.qqLink,
      });
      process.stdout.write(`\r同步进度 ${i + 1}/${Math.min(songlist.length, LIMIT)}`);
    }
    process.stdout.write("\n");

    const output = {
      source: `QQ音乐 · ${playlist.title}`,
      syncedAt: new Date().toISOString(),
      total: songs.length,
      songs,
    };
    await mkdir(path.dirname(DATA_FILE), { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(output, null, 2) + "\n", "utf8");
    console.log(`已写入 ${path.relative(ROOT, DATA_FILE)}，共 ${songs.length} 首，封面本地化 ${songs.filter((x) => x.cover).length} 张，歌词 ${songs.filter((x) => x.lrc).length} 首`);
  } finally {
    s.close();
  }
}

main().catch((err) => {
  console.error("\n[同步失败]", err.message);
  process.exitCode = 1;
});
