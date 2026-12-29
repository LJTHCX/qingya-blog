import { siteConfig } from "@/config";
import { visitStatsConfig } from "@/config/visitStatsConfig";
import { url } from "@/utils/url-utils";

interface PageViewTrackerState {
	lastPath: string;
	lastTrackedAt: number;
}

declare global {
	interface Window {
		__fireflyPageViewTracker?: PageViewTrackerState;
	}
}

const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;
const DUPLICATE_WINDOW_MS = 1200;

function createVisitorId(): string {
	try {
		if (typeof globalThis.crypto?.randomUUID === "function") {
			return globalThis.crypto.randomUUID();
		}
	} catch {
		// Fall through to the Math.random based identifier.
	}
	return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function getVisitorId(): string {
	try {
		const stored = window.localStorage.getItem(
			visitStatsConfig.visitorStorageKey,
		);
		if (stored && VISITOR_ID_PATTERN.test(stored)) return stored;
		const id = createVisitorId();
		window.localStorage.setItem(visitStatsConfig.visitorStorageKey, id);
		return id;
	} catch {
		// Storage can be blocked by privacy settings; use an in-memory id.
		return createVisitorId();
	}
}

function cleanDocumentTitle(): string {
	const suffix = ` - ${siteConfig.title}`;
	let title = document.title.trim();
	if (title.endsWith(suffix)) {
		title = title.slice(0, -suffix.length).trim();
	}
	return title;
}

function isAllowedHost(): boolean {
	return (visitStatsConfig.allowedHosts as readonly string[]).includes(
		window.location.hostname,
	);
}

function isExcludedPage(pathname: string): boolean {
	return (visitStatsConfig.excludedPages as readonly string[]).includes(
		pathname,
	);
}

function trackPageView(state: PageViewTrackerState): void {
	if (!visitStatsConfig.trackingEnabled || !isAllowedHost()) return;

	const path = window.location.pathname;
	if (isExcludedPage(path) || path.startsWith("/api/")) return;
	if (document.querySelector("[data-visits-exclude]")) return;

	const now = Date.now();
	if (
		state.lastPath === path &&
		now - state.lastTrackedAt < DUPLICATE_WINDOW_MS
	)
		return;
	state.lastPath = path;
	state.lastTrackedAt = now;

	const title = path === "/" ? "首页" : cleanDocumentTitle();
	const payload = JSON.stringify({
		path,
		title: title.slice(0, 100),
		visitorId: getVisitorId(),
	});

	try {
		void fetch(url(`${visitStatsConfig.apiBase}/track`), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: payload,
			keepalive: true,
			credentials: "omit",
			cache: "no-store",
		}).catch(() => {});
	} catch {
		// Tracking must never interfere with reading the site.
	}
}

function initStatsPanel(): void {
	if (!document.querySelector("[data-visits-panel]")) return;
	void import("@/scripts/stats-page")
		.then((module) => module.initStatsPage())
		.catch(() => {
			const root = document.querySelector<HTMLElement>("[data-visits-panel]");
			if (!root) return;
			root.querySelector("[data-visits-loading]")?.setAttribute("hidden", "");
			root.querySelector("[data-visits-content]")?.setAttribute("hidden", "");
			root.querySelector("[data-visits-error]")?.removeAttribute("hidden");
		});
}

/**
 * Install the page-view tracker once per full page load. Swup navigations are
 * observed through `astro:page-load`, which @swup/astro dispatches on
 * `page:view` for every client-side navigation.
 */
export function initPageViews(): void {
	if (typeof window === "undefined") return;

	if (window.__fireflyPageViewTracker) {
		// The script can be re-evaluated after a Swup swap; only refresh the
		// stats panel in that case (the page already has its tracker state).
		initStatsPanel();
		return;
	}

	const state: PageViewTrackerState = { lastPath: "", lastTrackedAt: 0 };
	window.__fireflyPageViewTracker = state;

	document.addEventListener("astro:page-load", () => {
		trackPageView(state);
		initStatsPanel();
	});

	const onReady = () => {
		trackPageView(state);
		initStatsPanel();
	};

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", onReady, { once: true });
	} else {
		onReady();
	}
}
