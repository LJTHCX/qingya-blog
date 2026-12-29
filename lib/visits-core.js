/**
 * Pure helpers for the blog's visit statistics.
 *
 * The same module is used by the Vercel Functions (api/) and by the Node.js
 * tests. It has no framework or storage dependencies.
 */

export const STATS_TIME_ZONE = "Asia/Shanghai";
export const STATS_VERSION = 1;
export const MAX_TRACKED_PAGES = 500;
export const MAX_TRACKED_VISITORS = 20_000;
export const MAX_DAILY_HISTORY = 30;
export const DEFAULT_TOP_PAGES = 10;

const MAX_PATH_LENGTH = 300;
const MAX_TITLE_LENGTH = 100;

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

const EXCLUDED_PREFIXES = [
	"/api/",
	"/_astro/",
	"/pagefind/",
	"/favicon/",
	"/assets/",
	"/stats/",
	"/404/",
];

const STATIC_FILE_RE =
	/\.(?:html?|css|js|mjs|cjs|json|xml|txt|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|mp4|webm|mp3|zip|pdf|wasm)$/i;

const BOT_UA_RE =
	/(?:bot|crawler|spider|crawl|slurp|bingpreview|facebookexternalhit|embedly|quora link preview|whatsapp|telegrambot|discordbot|slackbot|twitterbot|pinterest|vkshare|w3c_validator|lighthouse|pagespeed|headlesschrome|phantomjs|puppeteer|playwright|selenium|curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|axios\/|node-fetch|undici|go-http-client|java\/|okhttp|libwww-perl|postmanruntime|insomnia|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|uptimerobot|statuscake|pingdom)/i;

function toNonNegativeInt(value) {
	const number = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(number) || number <= 0) return 0;
	return Math.floor(number);
}

function isDateKey(value) {
	return typeof value === "string" && DATE_KEY_RE.test(value);
}

function isPlainObject(value) {
	return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Return YYYY-MM-DD for `date` in the statistics time zone. */
export function getDateKey(date = new Date(), timeZone = STATS_TIME_ZONE) {
	const parts = new Intl.DateTimeFormat("en-CA", {
		timeZone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(date);
	const pick = (type) => parts.find((part) => part.type === type)?.value ?? "";
	return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

/** Shift a YYYY-MM-DD calendar date by a number of days. */
export function shiftDateKey(dateKey, days) {
	const [year, month, day] = dateKey.split("-").map(Number);
	const date = new Date(Date.UTC(year, month - 1, day));
	date.setUTCDate(date.getUTCDate() + days);
	return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
		date.getUTCDate(),
	).padStart(2, "0")}`;
}

/** The last `count` calendar days, oldest first, ending on the day of `now`. */
export function getRecentDateKeys(now = new Date(), count = 7) {
	const todayKey = getDateKey(now);
	const keys = [];
	for (let offset = count - 1; offset >= 0; offset -= 1) {
		keys.push(shiftDateKey(todayKey, -offset));
	}
	return keys;
}

export function createEmptyStats(now = new Date()) {
	return {
		version: STATS_VERSION,
		startedAt: null,
		updatedAt: null,
		totalViews: 0,
		totalVisitors: 0,
		visitorHashes: [],
		today: { date: getDateKey(now), views: 0, visitors: 0, seen: [] },
		daily: {},
		pages: {},
	};
}

/**
 * Coerce an unknown JSON value into a complete, safe statistics object.
 * Unknown or corrupt fields fall back to empty values instead of throwing.
 */
export function coerceStats(raw, now = new Date()) {
	const empty = createEmptyStats(now);
	if (!isPlainObject(raw)) return empty;

	const stats = {
		version: STATS_VERSION,
		startedAt: typeof raw.startedAt === "string" && !Number.isNaN(Date.parse(raw.startedAt)) ? raw.startedAt : null,
		updatedAt: typeof raw.updatedAt === "string" && !Number.isNaN(Date.parse(raw.updatedAt)) ? raw.updatedAt : null,
		totalViews: toNonNegativeInt(raw.totalViews),
		totalVisitors: toNonNegativeInt(raw.totalVisitors),
		visitorHashes: Array.isArray(raw.visitorHashes)
			? raw.visitorHashes.filter((value) => typeof value === "string").slice(0, MAX_TRACKED_VISITORS)
			: [],
		today: { ...empty.today },
		daily: {},
		pages: {},
	};

	if (isPlainObject(raw.today) && isDateKey(raw.today.date)) {
		stats.today = {
			date: raw.today.date,
			views: toNonNegativeInt(raw.today.views),
			visitors: toNonNegativeInt(raw.today.visitors),
			seen: Array.isArray(raw.today.seen)
				? raw.today.seen.filter((value) => typeof value === "string").slice(0, MAX_TRACKED_VISITORS)
				: [],
		};
	}

	if (isPlainObject(raw.daily)) {
		for (const [dateKey, entry] of Object.entries(raw.daily)) {
			if (!isDateKey(dateKey) || !isPlainObject(entry)) continue;
			stats.daily[dateKey] = {
				views: toNonNegativeInt(entry.views),
				visitors: toNonNegativeInt(entry.visitors),
			};
		}
	}

	if (isPlainObject(raw.pages)) {
		let added = 0;
		for (const [path, entry] of Object.entries(raw.pages)) {
			if (added >= MAX_TRACKED_PAGES) break;
			if (typeof path !== "string" || !path.startsWith("/") || path.length > MAX_PATH_LENGTH) continue;
			if (!isPlainObject(entry)) continue;
			const views = toNonNegativeInt(entry.views);
			if (views <= 0) continue;
			stats.pages[path] = {
				views,
				title: sanitizeTitle(entry.title),
			};
			added += 1;
		}
	}

	return stats;
}

/**
 * Validate and normalize a page path sent by the browser.
 * Returns null for paths that must not be counted.
 */
export function normalizePath(raw) {
	if (typeof raw !== "string") return null;
	if (raw.length < 1 || raw.length > MAX_PATH_LENGTH) return null;
	if (!raw.startsWith("/") || raw.startsWith("//")) return null;
	if (/[\u0000-\u001f\u007f\s?#\\]/.test(raw)) return null;
	if (/%2f|%5c/i.test(raw)) return null;

	let path = raw;
	if (!path.endsWith("/")) {
		if (STATIC_FILE_RE.test(path)) return null;
		path += "/";
	}
	path = path.replace(/\/{2,}/g, "/");

	if (EXCLUDED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix))) return null;
	if (path.length > MAX_PATH_LENGTH) return null;
	return path;
}

export function sanitizeTitle(raw) {
	if (typeof raw !== "string") return "";
	const cleaned = raw
		.replace(/[\u0000-\u001f\u007f]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!cleaned) return "";
	return Array.from(cleaned).slice(0, MAX_TITLE_LENGTH).join("");
}

export function isValidVisitorId(raw) {
	return typeof raw === "string" && /^[A-Za-z0-9_-]{8,80}$/.test(raw);
}

/** Hash an anonymous browser visitor id before it is persisted. */
export async function hashVisitorId(visitorId) {
	const bytes = new TextEncoder().encode(`firefly-visits:v1:${visitorId}`);
	const digest = await crypto.subtle.digest("SHA-256", bytes);
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0"))
		.join("")
		.slice(0, 16);
}

export function isBotUserAgent(userAgent) {
	if (typeof userAgent !== "string") return true;
	const value = userAgent.trim();
	if (value.length < 10 || value.length > 512) return true;
	return BOT_UA_RE.test(value);
}

/**
 * Record one page view. Returns a new statistics object and never mutates the
 * input so callers can safely retry after a failed conditional write.
 */
export function recordVisit(current, input, now, visitorHash) {
	const stats = structuredClone(current);
	const at = now instanceof Date ? now : new Date(now);
	const atIso = at.toISOString();
	const todayKey = getDateKey(at);

	if (!stats.startedAt) stats.startedAt = atIso;
	if (typeof stats.version !== "number") stats.version = STATS_VERSION;
	if (!Array.isArray(stats.visitorHashes)) stats.visitorHashes = [];
	if (!isPlainObject(stats.daily)) stats.daily = {};
	if (!isPlainObject(stats.pages)) stats.pages = {};

	const isCurrentDay = isPlainObject(stats.today) && stats.today.date === todayKey;
	if (!isCurrentDay) {
		stats.today = { date: todayKey, views: 0, visitors: 0, seen: [] };
		stats.daily[todayKey] = { views: 0, visitors: 0 };
	} else {
		if (!Array.isArray(stats.today.seen)) stats.today.seen = [];
		if (!isPlainObject(stats.daily[todayKey])) {
			stats.daily[todayKey] = { views: stats.today.views, visitors: stats.today.visitors };
		}
	}

	stats.totalViews += 1;
	stats.today.views += 1;
	stats.daily[todayKey].views += 1;

	const alreadyKnownVisitor = stats.visitorHashes.includes(visitorHash);
	if (!alreadyKnownVisitor && stats.visitorHashes.length < MAX_TRACKED_VISITORS) {
		stats.visitorHashes.push(visitorHash);
		stats.totalVisitors += 1;
	}

	if (!stats.today.seen.includes(visitorHash) && stats.today.seen.length < MAX_TRACKED_VISITORS) {
		stats.today.seen.push(visitorHash);
		stats.today.visitors += 1;
		stats.daily[todayKey].visitors += 1;
	}

	const existingPage = stats.pages[input.path];
	if (isPlainObject(existingPage)) {
		existingPage.views = toNonNegativeInt(existingPage.views) + 1;
		if (input.title) existingPage.title = input.title;
	} else if (Object.keys(stats.pages).length < MAX_TRACKED_PAGES) {
		stats.pages[input.path] = { views: 1, title: input.title || "" };
	}

	const dateKeys = Object.keys(stats.daily).filter(isDateKey).sort();
	if (dateKeys.length > MAX_DAILY_HISTORY) {
		const keep = new Set(dateKeys.slice(-MAX_DAILY_HISTORY));
		for (const dateKey of Object.keys(stats.daily)) {
			if (!keep.has(dateKey)) delete stats.daily[dateKey];
		}
	}

	stats.updatedAt = atIso;
	return stats;
}

/** Build the public, privacy-safe payload returned by GET /api/stats. */
export function buildPublicStats(rawStats, now = new Date(), options = {}) {
	const stats = coerceStats(rawStats, now);
	const todayKey = getDateKey(now);
	const topPages = options.topPages ?? DEFAULT_TOP_PAGES;

	const today =
		stats.today.date === todayKey
			? { date: todayKey, views: stats.today.views, visitors: stats.today.visitors }
			: { date: todayKey, views: 0, visitors: 0 };

	const pages = Object.entries(stats.pages)
		.map(([path, entry]) => ({ path, title: entry.title || "", views: entry.views }))
		.filter((page) => page.views > 0)
		.sort((a, b) => b.views - a.views || a.path.localeCompare(b.path))
		.slice(0, topPages);

	const trend = getRecentDateKeys(now, 7).map((date) => {
		if (date === todayKey) return { date, views: today.views, visitors: today.visitors };
		const entry = stats.daily[date];
		return { date, views: entry?.views ?? 0, visitors: entry?.visitors ?? 0 };
	});

	return {
		configured: true,
		totalViews: stats.totalViews,
		totalVisitors: stats.totalVisitors,
		today,
		pages,
		trend,
		startedAt: stats.startedAt,
		updatedAt: stats.updatedAt,
		generatedAt: new Date(now).toISOString(),
		timezone: STATS_TIME_ZONE,
	};
}
