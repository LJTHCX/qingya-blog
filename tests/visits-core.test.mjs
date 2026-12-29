import assert from "node:assert/strict";
import test from "node:test";
import {
	buildPublicStats,
	coerceStats,
	createEmptyStats,
	getDateKey,
	getRecentDateKeys,
	hashVisitorId,
	isBotUserAgent,
	isValidVisitorId,
	normalizePath,
	recordVisit,
	sanitizeTitle,
	shiftDateKey,
} from "../lib/visits-core.js";

const NOW = new Date("2026-12-29T10:00:00.000Z");
const EDGE_UA =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";

test("normalizePath keeps valid pages and normalizes trailing slashes", () => {
	assert.equal(normalizePath("/"), "/");
	assert.equal(normalizePath("/posts/hello"), "/posts/hello/");
	assert.equal(normalizePath("/posts/hello/"), "/posts/hello/");
	assert.equal(normalizePath("/2"), "/2/");
	assert.equal(normalizePath("/posts/%E9%93%9C%E7%89%8C/"), "/posts/%E9%93%9C%E7%89%8C/");
});

test("normalizePath rejects non-page and dangerous paths", () => {
	for (const value of [
		null,
		undefined,
		42,
		"",
		"posts/hello",
		"//evil.example/",
		"https://evil.example/",
		"/posts/hello?ref=abc",
		"/posts/hello#top",
		"/posts/hello world/",
		"/posts/hello\\world/",
		"/api/track",
		"/api/track/",
		"/stats/",
		"/stats",
		"/404/",
		"/_astro/page.js",
		"/rss.xml",
		"/sitemap-index.xml",
		"/favicon/favicon.ico",
		"/pagefind/pagefind.js",
		"/X%2FY/",
		`/${"a".repeat(301)}`,
	]) {
		assert.equal(normalizePath(value), null, `expected rejection for ${String(value).slice(0, 60)}`);
	}
});

test("date helpers use the Asia/Shanghai calendar", () => {
	assert.equal(getDateKey(new Date("2026-12-29T15:59:59Z")), "2026-12-29");
	assert.equal(getDateKey(new Date("2026-12-29T16:00:00Z")), "2026-12-30");
	assert.equal(shiftDateKey("2026-12-31", 1), "2027-01-01");
	assert.equal(shiftDateKey("2026-03-01", -1), "2026-02-28");
	assert.deepEqual(getRecentDateKeys(NOW, 3), ["2026-12-27", "2026-12-28", "2026-12-29"]);
});

test("bot and visitor validation", () => {
	assert.equal(isBotUserAgent(EDGE_UA), false);
	assert.equal(
		isBotUserAgent(
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
		),
		false,
	);
	for (const ua of [
		"",
		"Googlebot/2.1 (+http://www.google.com/bot.html)",
		"curl/8.0.1",
		"python-requests/2.31.0",
		"Mozilla/5.0 HeadlessChrome/143.0.0.0 Safari/537.36",
		"Mozilla/5.0 (compatible; bingbot/2.0)",
	]) {
		assert.equal(isBotUserAgent(ua), true, `expected bot UA: ${ua}`);
	}

	assert.equal(isValidVisitorId("550e8400-e29b-41d4-a716-446655440000"), true);
	assert.equal(isValidVisitorId("visitor_12345678"), true);
	for (const value of ["", "short", "has space and more", "has/slash/value", "x".repeat(81), null]) {
		assert.equal(isValidVisitorId(value), false, `expected invalid visitor id: ${String(value)}`);
	}
});

test("sanitizeTitle strips control characters and limits length", () => {
	assert.equal(sanitizeTitle("  Hello\u0000   world\n "), "Hello world");
	assert.equal(sanitizeTitle(null), "");
	assert.equal(Array.from(sanitizeTitle("字".repeat(200))).length, 100);
});

test("recordVisit increments views and unique visitors without mutating input", async () => {
	const visitorA = await hashVisitorId("550e8400-e29b-41d4-a716-446655440000");
	const visitorB = await hashVisitorId("visitor-b-12345678");
	assert.equal(visitorA.length, 16);
	assert.notEqual(visitorA, visitorB);
	assert.equal(await hashVisitorId("550e8400-e29b-41d4-a716-446655440000"), visitorA);

	const empty = createEmptyStats(NOW);
	const first = recordVisit(empty, { path: "/", title: "首页" }, NOW, visitorA);
	assert.equal(empty.totalViews, 0);
	assert.equal(first.totalViews, 1);
	assert.equal(first.totalVisitors, 1);
	assert.equal(first.today.views, 1);
	assert.equal(first.today.visitors, 1);
	assert.equal(first.daily["2026-12-29"].views, 1);
	assert.equal(first.pages["/"].views, 1);
	assert.equal(first.pages["/"].title, "首页");
	assert.equal(first.startedAt, NOW.toISOString());
	assert.equal(first.updatedAt, NOW.toISOString());

	const second = recordVisit(first, { path: "/posts/hello/", title: "文章" }, NOW, visitorA);
	assert.equal(second.totalViews, 2);
	assert.equal(second.totalVisitors, 1);
	assert.equal(second.today.views, 2);
	assert.equal(second.today.visitors, 1);
	assert.equal(second.pages["/posts/hello/"].views, 1);

	const third = recordVisit(second, { path: "/", title: "首页" }, NOW, visitorB);
	assert.equal(third.totalViews, 3);
	assert.equal(third.totalVisitors, 2);
	assert.equal(third.today.views, 3);
	assert.equal(third.today.visitors, 2);
	assert.equal(third.pages["/"].views, 2);

	const nextDay = new Date("2026-12-30T10:00:00.000Z");
	const fourth = recordVisit(third, { path: "/", title: "首页" }, nextDay, visitorA);
	assert.equal(fourth.totalViews, 4);
	assert.equal(fourth.totalVisitors, 2);
	assert.equal(fourth.today.date, "2026-12-30");
	assert.equal(fourth.today.views, 1);
	assert.equal(fourth.today.visitors, 1);
	assert.equal(fourth.daily["2026-12-29"].views, 3);
	assert.equal(fourth.daily["2026-12-29"].visitors, 2);
	assert.equal(fourth.daily["2026-12-30"].views, 1);
});

test("recordVisit stops adding pages at the configured cap but keeps counting views", () => {
	let stats = createEmptyStats(NOW);
	for (let index = 0; index < 500; index += 1) {
		stats = recordVisit(stats, { path: `/p${index}/`, title: "" }, NOW, "aaaaaaaaaaaaaaaa");
	}
	assert.equal(Object.keys(stats.pages).length, 500);
	stats = recordVisit(stats, { path: "/overflow/", title: "" }, NOW, "aaaaaaaaaaaaaaaa");
	assert.equal(Object.keys(stats.pages).length, 500);
	assert.equal(stats.pages["/overflow/"], undefined);
	assert.equal(stats.totalViews, 501);
});

test("buildPublicStats sorts pages, builds a 7-day trend and hides private fields", () => {
	let stats = createEmptyStats(NOW);
	stats = recordVisit(stats, { path: "/", title: "首页" }, NOW, "aaaaaaaaaaaaaaaa");
	stats = recordVisit(stats, { path: "/", title: "首页" }, NOW, "bbbbbbbbbbbbbbbb");
	stats = recordVisit(stats, { path: "/posts/a/", title: "文章 A" }, NOW, "aaaaaaaaaaaaaaaa");
	stats = recordVisit(stats, { path: "/archive/", title: "归档" }, NOW, "cccccccccccccccc");

	const publicStats = buildPublicStats(stats, NOW);
	assert.equal(publicStats.totalViews, 4);
	assert.equal(publicStats.totalVisitors, 3);
	assert.deepEqual(publicStats.today, { date: "2026-12-29", views: 4, visitors: 3 });
	assert.equal(publicStats.pages.length, 3);
	assert.deepEqual(
		publicStats.pages.map((page) => [page.path, page.views]),
		[
			["/", 2],
			["/archive/", 1],
			["/posts/a/", 1],
		],
	);
	assert.equal(publicStats.trend.length, 7);
	assert.equal(publicStats.trend.at(-1).date, "2026-12-29");
	assert.equal(publicStats.trend.at(-1).views, 4);
	assert.equal(publicStats.trend.at(-2).views, 0);
	assert.equal(publicStats.timezone, "Asia/Shanghai");

	const serialized = JSON.stringify(publicStats);
	assert.equal(serialized.includes("visitorHashes"), false);
	assert.equal(serialized.includes('"seen"'), false);
});

test("buildPublicStats treats a previous day as zero for today", () => {
	const yesterdays = recordVisit(createEmptyStats(new Date("2026-12-28T10:00:00Z")), { path: "/", title: "首页" }, new Date("2026-12-28T10:00:00Z"), "aaaaaaaaaaaaaaaa");
	const publicStats = buildPublicStats(yesterdays, NOW);
	assert.equal(publicStats.totalViews, 1);
	assert.deepEqual(publicStats.today, { date: "2026-12-29", views: 0, visitors: 0 });
	assert.equal(publicStats.trend.at(-2).views, 1);
});

test("coerceStats tolerates corrupt or partial data", () => {
	const empty = coerceStats(null, NOW);
	assert.equal(empty.totalViews, 0);
	assert.deepEqual(empty.visitorHashes, []);
	assert.equal(empty.today.date, "2026-12-29");

	const coerced = coerceStats(
		{
			totalViews: "12",
			totalVisitors: -3,
			visitorHashes: "not-an-array",
			today: { date: "bad", views: 4 },
			daily: { "2026-12-28": { views: "2", visitors: 1 }, bad: { views: 9 }, "2026-12-27": null },
			pages: { "/ok/": { views: "3", title: "  Ok  " }, "bad-no-slash": { views: 5 } },
			startedAt: "not-a-date",
		},
		NOW,
	);
	assert.equal(coerced.totalViews, 12);
	assert.equal(coerced.totalVisitors, 0);
	assert.deepEqual(coerced.visitorHashes, []);
	assert.equal(coerced.today.date, "2026-12-29");
	assert.deepEqual(coerced.daily, { "2026-12-28": { views: 2, visitors: 1 } });
	assert.deepEqual(coerced.pages, { "/ok/": { views: 3, title: "Ok" } });
	assert.equal(coerced.startedAt, null);
	assert.equal(JSON.stringify(coerced).includes("visitorHashes"), true);
});
