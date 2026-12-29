import { isBotUserAgent, normalizePath, isValidVisitorId } from "./visits-core.js";

const MAX_BODY_BYTES = 2048;

const JSON_HEADERS = {
	"Content-Type": "application/json; charset=utf-8",
	"Cache-Control": "no-store, max-age=0",
	"CDN-Cache-Control": "no-store",
	"X-Content-Type-Options": "nosniff",
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { ...JSON_HEADERS, ...extraHeaders },
	});
}

function noContentResponse() {
	return new Response(null, {
		status: 204,
		headers: {
			"Cache-Control": "no-store, max-age=0",
			"CDN-Cache-Control": "no-store",
		},
	});
}

function safeErrorMessage(message) {
	if (typeof message !== "string") return null;
	if (message.startsWith("Vercel Blob:") || message === "visits_write_conflict") return message.slice(0, 400);
	return null;
}

function requestHost(request) {
	const headerHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
	if (headerHost) return headerHost.split(",")[0].trim().toLowerCase();
	try {
		return new URL(request.url).host.toLowerCase();
	} catch {
		return "";
	}
}

/** Only accept POSTs initiated by a page on the same deployment. */
export function isSameOriginRequest(request) {
	const host = requestHost(request);
	if (!host) return false;

	const origin = request.headers.get("origin");
	const referer = request.headers.get("referer");
	let source = origin || referer || "";
	if (!source) return false;

	try {
		return new URL(source).host.toLowerCase() === host;
	} catch {
		return false;
	}
}

async function readLimitedText(request, limit) {
	if (!request.body) return "";
	const reader = request.body.getReader();
	const chunks = [];
	let total = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			total += value.byteLength;
			if (total > limit) {
				await reader.cancel().catch(() => {});
				return null;
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}

	const bytes = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		bytes.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return new TextDecoder().decode(bytes);
}

export function createStatsHandler(store) {
	return async function handleStats(request) {
		if (request.method !== "GET") {
			return jsonResponse({ error: "method_not_allowed" }, 405, { Allow: "GET" });
		}
		try {
			const stats = await store.getPublicStats();
			return jsonResponse(stats, 200);
		} catch (error) {
			if (error?.name === "VisitsNotConfiguredError") {
				return jsonResponse({ configured: false, error: "not_configured" }, 503);
			}
			console.error("[visits] failed to read stats", error?.name || "Error", error?.code || "");
			return jsonResponse({ configured: true, error: "stats_unavailable" }, 500);
		}
	};
}

export function createTrackHandler(store) {
	return async function handleTrack(request) {
		if (request.method !== "POST") {
			return jsonResponse({ error: "method_not_allowed" }, 405, { Allow: "POST" });
		}

		try {
			const contentType = (request.headers.get("content-type") || "").toLowerCase();
			if (!contentType.startsWith("application/json")) {
				return jsonResponse({ error: "unsupported_media_type" }, 415);
			}
			if (!isSameOriginRequest(request)) {
				return jsonResponse({ error: "forbidden" }, 403);
			}

			const declaredLength = Number(request.headers.get("content-length") || "0");
			if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
				return jsonResponse({ error: "payload_too_large" }, 413);
			}

			const text = await readLimitedText(request, MAX_BODY_BYTES);
			if (text === null) {
				return jsonResponse({ error: "payload_too_large" }, 413);
			}

			// Silently ignore bots without spending a Blob read/write.
			if (isBotUserAgent(request.headers.get("user-agent") || "")) {
				return noContentResponse();
			}

			let body;
			try {
				body = JSON.parse(text);
			} catch {
				return jsonResponse({ error: "invalid_json" }, 400);
			}
			if (!body || typeof body !== "object" || Array.isArray(body)) {
				return jsonResponse({ error: "invalid_body" }, 400);
			}

			const path = normalizePath(body.path);
			if (!path) return jsonResponse({ error: "invalid_path" }, 400);
			if (!isValidVisitorId(body.visitorId)) {
				return jsonResponse({ error: "invalid_visitor" }, 400);
			}

			await store.track({
				path,
				title: typeof body.title === "string" ? body.title : "",
				visitorId: body.visitorId,
			});
			return noContentResponse();
		} catch (error) {
			if (error?.name === "VisitsNotConfiguredError") {
				return jsonResponse({ error: "not_configured" }, 503);
			}
			if (error?.name === "VisitValidationError") {
				return jsonResponse({ error: "invalid_request" }, 400);
			}
			console.error(
				"[visits] failed to record visit",
				JSON.stringify({
					name: error?.name || "Error",
					code: error?.code || null,
					message: safeErrorMessage(error?.message),
					attempt: error?.attempt ?? null,
					attempts: error?.attempts ?? null,
					etagUsed: error?.etagUsed ?? null,
					lastEtag: error?.lastEtag ?? null,
					lastErrorMessage: safeErrorMessage(error?.lastErrorMessage),
					cause: safeErrorMessage(error?.cause?.message),
				}),
			);
			return jsonResponse({ error: "track_failed" }, 500);
		}
	};
}
