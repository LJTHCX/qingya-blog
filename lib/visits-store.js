import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from "@vercel/blob";
import {
	buildPublicStats,
	coerceStats,
	createEmptyStats,
	hashVisitorId,
	isValidVisitorId,
	normalizePath,
	recordVisit,
	sanitizeTitle,
} from "./visits-core.js";

export const VISITS_BLOB_PATH = "stats/visits.json";

const MAX_WRITE_ATTEMPTS = 8;
const BLOB_CACHE_SECONDS = 60;

export class VisitsNotConfiguredError extends Error {
	constructor() {
		super("visits_not_configured");
		this.name = "VisitsNotConfiguredError";
	}
}

export class VisitValidationError extends Error {
	constructor(message = "invalid_visit") {
		super(message);
		this.name = "VisitValidationError";
	}
}

export function isVisitsConfigured(env = process.env) {
	return Boolean(env?.BLOB_READ_WRITE_TOKEN || env?.BLOB_STORE_ID);
}

function isPreconditionFailure(error) {
	if (error instanceof BlobPreconditionFailedError) return true;
	if (!error || typeof error !== "object") return false;
	return (
		error.name === "BlobPreconditionFailedError" ||
		error.code === "precondition_failed" ||
		/etag mismatch|precondition failed/i.test(String(error.message || ""))
	);
}

/**
 * Create a stats store backed by a single private Vercel Blob.
 * Dependencies are injectable so the optimistic-concurrency path can be
 * exercised by the local test suite without network access.
 */
export function createVisitsStore({
	getBlob = get,
	headBlob = head,
	putBlob = put,
	blobPath = VISITS_BLOB_PATH,
	env = process.env,
	now = () => new Date(),
	sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
	random = Math.random,
	maxAttempts = MAX_WRITE_ATTEMPTS,
} = {}) {
	function ensureConfigured() {
		if (!isVisitsConfigured(env)) throw new VisitsNotConfiguredError();
	}

	async function readCurrent({ withEtag = false } = {}) {
		let strongEtag = null;

		if (withEtag) {
			// The ETag on a private Blob download can be weak (W/"..."), and
			// If-Match requires a strong ETag. The metadata API returns the
			// canonical strong ETag, so always read it before the content.
			// Doing it in this order keeps the update safe: if the blob
			// changes before the content read, the conditional write fails
			// and the whole read-modify-write cycle is retried.
			try {
				const metadata = await headBlob(blobPath);
				strongEtag = metadata.etag;
			} catch (error) {
				if (error instanceof BlobNotFoundError) {
					return { stats: null, etag: null };
				}
				throw error;
			}
		}

		const result = await getBlob(blobPath, { access: "private", useCache: false });
		if (!result || result.statusCode !== 200) {
			return { stats: null, etag: null };
		}
		const text = await new Response(result.stream).text();
		let parsed = null;
		try {
			parsed = JSON.parse(text);
		} catch {
			parsed = null;
		}
		return {
			stats: coerceStats(parsed, now()),
			etag: withEtag ? strongEtag : result.blob.etag,
		};
	}

	async function getPublicStats() {
		ensureConfigured();
		const current = await readCurrent();
		return buildPublicStats(current.stats ?? createEmptyStats(now()), now());
	}

	async function track(rawInput) {
		ensureConfigured();

		const path = normalizePath(rawInput?.path);
		if (!path) throw new VisitValidationError("invalid_path");
		if (!isValidVisitorId(rawInput?.visitorId)) throw new VisitValidationError("invalid_visitor");

		const title = sanitizeTitle(rawInput?.title);
		const visitorHash = await hashVisitorId(rawInput.visitorId);
		let lastConflict = null;
		let lastEtag = "";

		for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
			const current = await readCurrent({ withEtag: true });
			const at = now();
			const base = current.stats ?? createEmptyStats(at);
			const next = recordVisit(base, { path, title }, at, visitorHash);
			const payload = JSON.stringify(next);
			const options = {
				access: "private",
				addRandomSuffix: false,
				contentType: "application/json",
				cacheControlMaxAge: BLOB_CACHE_SECONDS,
			};

			if (current.stats === null) {
				// First write: never overwrite a blob that another invocation may
				// have created between our read and this write.
				try {
					await putBlob(blobPath, payload, { ...options, allowOverwrite: false });
					return next;
				} catch (error) {
					let existing = null;
					try {
						existing = await readCurrent();
					} catch {
						existing = null;
					}
					if (existing?.stats) {
						await sleep(15 + Math.floor(random() * 40));
						continue;
					}
					throw error;
				}
			}

			try {
				await putBlob(blobPath, payload, {
					...options,
					allowOverwrite: true,
					ifMatch: current.etag,
				});
				return next;
			} catch (error) {
				if (!isPreconditionFailure(error)) {
					error.attempt = attempt + 1;
					error.etagUsed = current.etag;
					throw error;
				}
				lastConflict = error;
				lastEtag = current.etag;
				await sleep(Math.min(200, 15 + attempt * 20 + Math.floor(random() * 40)));
			}
		}

		const conflict = new Error("visits_write_conflict");
		conflict.code = "visits_write_conflict";
		conflict.attempts = maxAttempts;
		conflict.lastEtag = lastEtag;
		conflict.lastErrorMessage = lastConflict?.message || "";
		throw conflict;
	}

	return { getPublicStats, track };
}

export const defaultVisitsStore = createVisitsStore();
