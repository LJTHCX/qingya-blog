import assert from "node:assert/strict";
import test from "node:test";
import { BlobNotFoundError, BlobPreconditionFailedError } from "@vercel/blob";
import {
	createVisitsStore,
	VisitValidationError,
	VisitsNotConfiguredError,
} from "../lib/visits-store.js";

class FakeBlobBackend {
	constructor({ delayMs = 0, weakGetEtag = false } = {}) {
		this.content = null;
		this.version = 0;
		this.delayMs = delayMs;
		this.weakGetEtag = weakGetEtag;
		this.calls = { get: 0, head: 0, put: 0, conflicts: 0, createConflicts: 0 };
		this.get = this.get.bind(this);
		this.head = this.head.bind(this);
		this.put = this.put.bind(this);
	}

	get etag() {
		return `"etag-${this.version}"`;
	}

	async wait() {
		if (this.delayMs <= 0) return;
		await new Promise((resolve) => setTimeout(resolve, Math.random() * this.delayMs));
	}

	async get(pathname) {
		this.calls.get += 1;
		await this.wait();
		if (this.content === null) return null;
		const snapshot = { content: this.content, etag: this.etag };
		return {
			statusCode: 200,
			blob: {
				pathname,
				etag: this.weakGetEtag ? `W/${snapshot.etag}` : snapshot.etag,
				contentType: "application/json",
				size: snapshot.content.length,
			},
			stream: new Response(snapshot.content).body,
		};
	}

	async head(pathname) {
		this.calls.head += 1;
		await this.wait();
		if (this.content === null) throw new BlobNotFoundError();
		return { pathname, etag: this.etag };
	}

	async put(pathname, body, options) {
		this.calls.put += 1;
		await this.wait();

		if (this.content !== null) {
			if (options.allowOverwrite === false) {
				this.calls.createConflicts += 1;
				const error = new Error("Vercel Blob: blob already exists");
				error.code = "already_exists";
				throw error;
			}
			if (options.ifMatch && options.ifMatch !== this.etag) {
				this.calls.conflicts += 1;
				throw new BlobPreconditionFailedError();
			}
		} else if (options.ifMatch) {
			this.calls.conflicts += 1;
			throw new BlobPreconditionFailedError();
		}

		this.content = typeof body === "string" ? body : await new Response(body).text();
		this.version += 1;
		return { pathname, etag: this.etag };
	}

	parse() {
		return this.content === null ? null : JSON.parse(this.content);
	}
}

const ENV = { BLOB_STORE_ID: "store_test" };

function makeStore(fake, overrides = {}) {
	return createVisitsStore({
		env: ENV,
		getBlob: fake.get,
		headBlob: fake.head,
		putBlob: fake.put,
		sleep: (milliseconds) => new Promise((resolve) => setTimeout(resolve, Math.min(milliseconds, 8))),
		...overrides,
	});
}

function visitor(index) {
	return `visitor-${String(index).padStart(4, "0")}-abcdef`;
}

test("store reports not configured without Blob credentials", async () => {
	const fake = new FakeBlobBackend();
	const store = makeStore(fake, { env: {} });
	await assert.rejects(() => store.getPublicStats(), VisitsNotConfiguredError);
	await assert.rejects(() => store.track({ path: "/", visitorId: visitor(1) }), VisitsNotConfiguredError);
	assert.equal(fake.calls.get, 0);
});

test("empty store returns a complete zero payload", async () => {
	const fake = new FakeBlobBackend();
	const store = makeStore(fake);
	const stats = await store.getPublicStats();
	assert.equal(stats.configured, true);
	assert.equal(stats.totalViews, 0);
	assert.equal(stats.totalVisitors, 0);
	assert.deepEqual(stats.pages, []);
	assert.equal(stats.trend.length, 7);
	assert.equal(fake.calls.put, 0);
});

test("conditional writes use the strong ETag from head when the download ETag is weak", async () => {
	const fake = new FakeBlobBackend({ weakGetEtag: true });
	const store = makeStore(fake);
	await store.track({ path: "/", title: "首页", visitorId: visitor(1) });
	await store.track({ path: "/", title: "首页", visitorId: visitor(2) });

	const stats = await store.getPublicStats();
	assert.equal(stats.totalViews, 2);
	assert.equal(stats.totalVisitors, 2);
	assert.equal(fake.parse().totalViews, 2);
	assert.ok(fake.calls.head >= 2);
});

test("store validates paths and visitor ids before writing", async () => {
	const fake = new FakeBlobBackend();
	const store = makeStore(fake);
	await assert.rejects(() => store.track({ path: "/api/track", visitorId: visitor(1) }), VisitValidationError);
	await assert.rejects(() => store.track({ path: "/", visitorId: "short" }), VisitValidationError);
	assert.equal(fake.calls.put, 0);
});

test("store normalizes paths and titles when recording", async () => {
	const fake = new FakeBlobBackend();
	const store = makeStore(fake);
	await store.track({ path: "/posts/hello", title: "  Hello   world  ", visitorId: visitor(1) });
	const saved = fake.parse();
	assert.equal(saved.totalViews, 1);
	assert.equal(saved.totalVisitors, 1);
	assert.deepEqual(saved.pages, { "/posts/hello/": { views: 1, title: "Hello world" } });
	assert.equal(saved.visitorHashes.length, 1);
	assert.equal(JSON.stringify(saved).includes("visitor-0001-abcdef"), false);
});

test("retries a failed conditional write and keeps the increment", async () => {
	const fake = new FakeBlobBackend();
	const store = makeStore(fake);
	await store.track({ path: "/", title: "首页", visitorId: visitor(1) });

	let failedOnce = false;
	const conditionalPut = async (pathname, body, options) => {
		if (!failedOnce && options.ifMatch) {
			failedOnce = true;
			throw new BlobPreconditionFailedError();
		}
		return fake.put(pathname, body, options);
	};
	const retryingStore = makeStore(fake, { putBlob: conditionalPut });
	await retryingStore.track({ path: "/", title: "首页", visitorId: visitor(1) });

	const stats = await store.getPublicStats();
	assert.equal(stats.totalViews, 2);
	assert.equal(stats.totalVisitors, 1);
	assert.equal(stats.pages[0].views, 2);
});

test("concurrent visits converge without losing updates", async () => {
	const fake = new FakeBlobBackend({ delayMs: 6 });
	const store = makeStore(fake, { maxAttempts: 80 });

	const tasks = Array.from({ length: 24 }, (_, index) =>
		store.track({
			path: `/posts/post-${index}/`,
			title: `Post ${index}`,
			visitorId: visitor(index % 10),
		}),
	);
	await Promise.all(tasks);

	const stats = await store.getPublicStats();
	assert.equal(stats.totalViews, 24);
	assert.equal(stats.totalVisitors, 10);
	assert.equal(stats.today.views, 24);
	assert.equal(stats.today.visitors, 10);
	assert.equal(stats.pages.length, 10);
	for (const page of stats.pages) assert.equal(page.views, 1);
	assert.equal(Object.keys(fake.parse().pages).length, 24);
	assert.ok(fake.calls.put >= 24);
});

test("concurrent first visits create exactly one blob and count everyone", async () => {
	const fake = new FakeBlobBackend({ delayMs: 6 });
	const store = makeStore(fake, { maxAttempts: 80 });

	await Promise.all(
		Array.from({ length: 12 }, (_, index) =>
			store.track({ path: "/", title: "首页", visitorId: visitor(index) }),
		),
	);

	const stats = await store.getPublicStats();
	assert.equal(stats.totalViews, 12);
	assert.equal(stats.totalVisitors, 12);
	assert.equal(stats.today.views, 12);
	assert.equal(stats.today.visitors, 12);
	assert.equal(fake.parse().totalViews, 12);
});
