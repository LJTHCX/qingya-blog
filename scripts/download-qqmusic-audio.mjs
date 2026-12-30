#!/usr/bin/env node
// 通过本机已登录的 QQ 音乐网页会话，为 src/data/qqmusic-likes.json 中的歌曲下载音频到 public/music/audio/。
// 依赖 Node 22+ 全局 WebSocket，零第三方依赖；不保存任何登录凭据到项目仓库。
//
// 用法：pnpm download:qqmusic-audio
// 可选环境变量：QM_CDP_PORT（默认 9222）、QM_CONCURRENCY（默认 3）

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.QM_CDP_PORT || 9222);
const CONCURRENCY = Number(process.env.QM_CONCURRENCY || 3);
const DATA_FILE = path.join(ROOT, "src/data/qqmusic-likes.json");
const AUDIO_DIR = path.join(ROOT, "public/music/audio");

async function cdpConnect() {
  let targets;
  try {
    targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
  } catch {
    throw new Error(
      `无法连接浏览器调试端口 ${PORT}。请先启动专用 Edge：msedge --user-data-dir=".qqmusic-profile" --remote-debugging-port=${PORT} https://y.qq.com/`,
    );
  }
  const target = targets.find((t) => t.type === "page" && /y\.qq\.com/.test(t.url));
  if (!target) throw new Error("浏览器中没有 y.qq.com 页面，请先打开并登录");

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("CDP WebSocket 连接超时")), 10000);
    ws.addEventListener("open", () => { clearTimeout(t); resolve(); }, { once: true });
    ws.addEventListener("error", (e) => { clearTimeout(t); reject(new Error("CDP WebSocket 错误: " + (e.message || "unknown"))); }, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id !== undefined && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    }
  });
  await send("Runtime.enable");
  async function send(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  }
  return { evaluate, close: () => { try { ws.close(); } catch {} } };
}

async function getMediaMid(s, mid) {
  try {
    const res = await s.evaluate(
      `fetch('https://i.y.qq.com/v8/fcg-bin/fcg_play_single_song.fcg?songmid=${encodeURIComponent(mid)}&format=json', { credentials: 'include' }).then(r => r.json()).then(j => JSON.stringify(j))`,
    );
    const d = JSON.parse(res);
    return d?.data?.[0]?.file?.media_mid || mid;
  } catch {
    return mid;
  }
}

async function requestVkey(s, mid, mediaMid, prefix, suffix) {
  const body = JSON.stringify({
    req_1: {
      module: "vkey.GetVkeyServer",
      method: "CgiGetVkey",
      param: {
        filename: [`${prefix}${mediaMid}.${suffix}`],
        guid: "10000",
        songmid: [mid],
        songtype: [0],
        uin: "0",
        loginflag: 1,
        platform: "20",
      },
    },
    loginUin: "0",
    comm: { uin: "0", format: "json", ct: 24, cv: 0 },
  });
  const expr = `fetch('https://u.y.qq.com/cgi-bin/musicu.fcg', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json;charset=UTF-8' },
    body: ${JSON.stringify(body)}
  }).then(r => r.json()).then(j => JSON.stringify(j))`;
  const json = JSON.parse(await s.evaluate(expr));
  const d = json?.req_1?.data || {};
  const purl = d?.midurlinfo?.[0]?.purl || "";
  const sip = d?.sip || [];
  if (!purl || sip.length === 0) return "";
  return sip.map((host) => host + purl);
}

function isValidAudio(buf) {
  if (buf.length < 20000) return false;
  const head = buf.subarray(0, 12).toString("latin1");
  return head.includes("ID3") || head.includes("ftyp") || buf[0] === 0xff;
}

async function downloadOne(s, song) {
  const mid = song.mid;
  if (!mid) return { ok: false, reason: "缺少 songmid" };
  const mediaMid = await getMediaMid(s, mid);
  for (const [prefix, suffix] of [["M500", "mp3"], ["C400", "m4a"], ["M800", "mp3"]]) {
    let urls;
    try {
      urls = await requestVkey(s, mid, mediaMid, prefix, suffix);
    } catch (e) {
      continue;
    }
    for (const u of urls) {
      try {
        const res = await fetch(u, {
          headers: { Referer: "https://y.qq.com/", "User-Agent": "Mozilla/5.0" },
          signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (!isValidAudio(buf)) continue;
        await mkdir(AUDIO_DIR, { recursive: true });
        const file = path.join(AUDIO_DIR, `${mid}.${suffix}`);
        await writeFile(file, buf);
        return { ok: true, url: `/music/audio/${mid}.${suffix}`, size: buf.length, format: suffix };
      } catch {}
    }
  }
  return { ok: false, reason: "无可用音源（版权限制或已下架）" };
}

async function main() {
  const data = JSON.parse(await readFile(DATA_FILE, "utf8"));
  const songs = data.songs || [];
  const s = await cdpConnect();
  const results = new Map();
  try {
    let cursor = 0;
    let done = 0;
    async function worker() {
      while (cursor < songs.length) {
        const idx = cursor++;
        const song = songs[idx];
        const r = await downloadOne(s, song);
        results.set(idx, r);
        done++;
        process.stdout.write(`\r下载进度 ${done}/${songs.length}（成功 ${[...results.values()].filter((x) => x.ok).length}）`);
      }
    }
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, songs.length) }, worker));
    process.stdout.write("\n");

    let ok = 0;
    const failed = [];
    songs.forEach((song, idx) => {
      const r = results.get(idx);
      if (r?.ok) {
        song.url = r.url;
        ok++;
      } else {
        song.url = "";
        failed.push(`${idx + 1}. ${song.name} - ${song.artist}`);
      }
    });
    data.syncedAt = new Date().toISOString();
    data.audioDownloadedAt = new Date().toISOString();
    await writeFile(DATA_FILE, JSON.stringify(data, null, 2) + "\n", "utf8");
    console.log(`完成：${ok}/${songs.length} 首可本地播放，音频目录 public/music/audio/`);
    if (failed.length) {
      console.log(`\n以下 ${failed.length} 首无可用音源（仍保留歌名/封面/歌词与 QQ 音乐跳转）：`);
      console.log(failed.join("\n"));
    }
  } finally {
    s.close();
  }
}

main().catch((err) => {
  console.error("\n[下载失败]", err.message);
  process.exitCode = 1;
});
