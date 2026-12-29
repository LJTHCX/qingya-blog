import assert from "node:assert/strict";
import test from "node:test";
import {
	createStatsHandler,
	createTrackHandler,
	isSameOriginRequest,
} from "../lib/visits-http.js";
import { VisitsNotConfiguredError } from "../lib/visits-store.js";

const ORIGIN = "https://www.7a7a68.xyz";
const EDGE_UA =
	"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";

function makeTrackRequest(body, { headers = {}, method = "POST" } = {}) {
	return new Request(`${ORIGIN}/api/track`, {
		method,
		headers: {
			"content-type": "application/json",
			origin: ORIGIN,
			"user-agent": EDGE_UA,
			...headers,
		},
		body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
	});
}

function makeStatsRequest({ method = "GET", headers = {} } = {}) {
	return new Request(`${ORIGIN}/api/stats`, { method, headers });
}

test("same-origin check compares Origin or Referer with the request host", () => {
	assert.equal(
		isSameOriginRequest(
			new Request(`${ORIGIN}/api/track`, {
				method: "POST",
				headers: { origin: ORIGIN, "x-forwarded-host": "www.7a7a68.xyz" },
			}),
		),
		true,
	);
	assert.equal(
		isSameOriginRequest(
			new Request(`${ORIGIN}/api/track`, {
				method: "POST",
				headers: { origin: "https://evil.example", "x-forwarded-host": "www.7a7a68.xyz" },
			}),
		),
		false,
	);
	assert.equal(
		isSameOriginRequest(
			new Request(`${ORIGIN}/api/track`, {
				method: "POST",
				headers: { referer: `${ORIGIN}/posts/hello/` },
			}),
		),
		true,
	);
	assert.equal(isSameOriginRequest(new Request(`${ORIGIN}/api/track`, { method: "POST" })), false);
	assert.equal(
		isSameOriginRequest(
			new Request(`${ORIGIN}/api/track`, {
				method: "POST",
				headers: { origin: "null", "x-forwarded-host": "www.7a7a68.xyz" },
			}),
		),
		false,
	);
});

test("valid track request reaches the store with normalized data", async () => {
	const recorded = [];
	const handler = createTrackHandler({
		track: async (input) => {
			recorded.push(input);
		},
	});
	const response = await handler(
		makeTrackRequest({ path: "/posts/hello", title: " Hello ", visitorId: "550e8400-e29b-41d4-a716-446655440000" }),
	);
	assert.equal(response.status, 204);
	assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
	assert.deepEqual(recorded, [
		{
			path: "/posts/hello/",
			title: " Hello ",
			visitorId: "550e8400-e29b-41d4-a716-446655440000",
		},
	]);
});

test("track request rejects cross-site, wrong content type and wrong method", async () => {
	let called = 0;
	const handler = createTrackHandler({
		track: async () => {
			called += 1;
		},
	});

	const crossSite = await handler(makeTrackRequest({ path: "/", visitorId: "visitor-0001-abcdef" }, { headers: { origin: "https://evil.example" } }));
	assert.equal(crossSite.status, 403);

	const noOrigin = await handler(
		new Request(`${ORIGIN}/api/track`, {
			method: "POST",
			headers: { "content-type": "application/json", "user-agent": EDGE_UA },
			body: JSON.stringify({ path: "/", visitorId: "visitor-0001-abcdef" }),
		}),
	);
	assert.equal(noOrigin.status, 403);

	const wrongType = await handler(makeTrackRequest({ path: "/", visitorId: "visitor-0001-abcdef" }, { headers: { "content-type": "text/plain" } }));
	assert.equal(wrongType.status, 415);

	const wrongMethod = await handler(makeTrackRequest(undefined, { method: "GET" }));
	assert.equal(wrongMethod.status, 405);
	assert.equal(called, 0);
});

test("track request silently ignores bots without touching storage", async () => {
	let called = 0;
	const handler = createTrackHandler({
		track: async () => {
			called += 1;
		},
	});
	const response = await handler(
		makeTrackRequest(
			{ path: "/", visitorId: "visitor-0001-abcdef" },
			{ headers: { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" } },
		),
	);
	assert.equal(response.status, 204);
	assert.equal(called, 0);
});

test("track request validates JSON, size, path and visitor id", async () => {
	let called = 0;
	const handler = createTrackHandler({
		track: async () => {
			called += 1;
		},
	});

	assert.equal((await handler(makeTrackRequest("{not json"))).status, 400);
	assert.equal((await handler(makeTrackRequest([]))).status, 400);
	assert.equal((await handler(makeTrackRequest({ path: "/api/track", visitorId: "visitor-0001-abcdef" }))).status, 400);
	assert.equal((await handler(makeTrackRequest({ path: "/", visitorId: "bad" }))).status, 400);
	assert.equal(
		(await handler(makeTrackRequest({ path: "/", visitorId: "visitor-0001-abcdef", title: "x".repeat(3000) }))).status,
		413,
	);
	assert.equal(called, 0);
});

test("track request maps store failures to safe responses and logs no input data", async () => {
	const notConfigured = createTrackHandler({
		track: async () => {
			throw new VisitsNotConfiguredError();
		},
	});
	const unavailable = await notConfigured(makeTrackRequest({ path: "/", visitorId: "visitor-0001-abcdef" }));
	assert.equal(unavailable.status, 503);
	assert.deepEqual(await unavailable.json(), { error: "not_configured" });

	const originalError = console.error;
	const logged = [];
	console.error = (...args) => logged.push(args);
	try {
		const failing = createTrackHandler({
			track: async () => {
				throw new Error("secret path /private/thing");
			},
		});
		const response = await failing(makeTrackRequest({ path: "/", visitorId: "visitor-0001-abcdef" }));
		assert.equal(response.status, 500);
		assert.deepEqual(await response.json(), { error: "track_failed" });
		assert.equal(JSON.stringify(logged).includes("/private/thing"), false);
	} finally {
		console.error = originalError;
	}
});

test("stats GET returns the payload with no-store headers", async () => {
	const payload = { configured: true, totalViews: 3, totalVisitors: 2, today: { date: "2026-12-29", views: 1, visitors: 1 }, pages: [], trend: [] };
	const handler = createStatsHandler({ getPublicStats: async () => payload });
	const response = await handler(makeStatsRequest());
	assert.equal(response.status, 200);
	assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
	assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
	assert.equal(response.headers.get("cdn-cache-control"), "no-store");
	assert.deepEqual(await response.json(), payload);
});

test("stats GET distinguishes unconfigured and temporary failures", async () => {
	const unconfigured = createStatsHandler({
		getPublicStats: async () => {
			throw new VisitsNotConfiguredError();
		},
	});
	const first = await unconfigured(makeStatsRequest());
	assert.equal(first.status, 503);
	assert.deepEqual(await first.json(), { configured: false, error: "not_configured" });

	const originalError = console.error;
	console.error = () => {};
	try {
		const failing = createStatsHandler({
			getPublicStats: async () => {
				throw new Error("storage offline");
			},
		});
		const second = await failing(makeStatsRequest());
		assert.equal(second.status, 500);
		assert.deepEqual(await second.json(), { configured: true, error: "stats_unavailable" });
	} finally {
		console.error = originalError;
	}

	const wrongMethod = createStatsHandler({ getPublicStats: async () => ({}) });
	assert.equal((await wrongMethod(makeStatsRequest({ method: "POST" }))).status, 405);
});
