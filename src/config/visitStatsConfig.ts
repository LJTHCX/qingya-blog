/**
 * Configuration for the visit statistics page (/stats/ and /api/*).
 *
 * Tracking only runs on the production hostnames below. Local development,
 * preview deployments and other aliases are intentionally ignored so they do
 * not pollute the public numbers.
 */
export const visitStatsConfig = {
	/** Record page views on the allowed hosts below. */
	trackingEnabled: true,
	/** Hostnames whose page views are counted. */
	allowedHosts: ["7a7a68.xyz", "www.7a7a68.xyz", "qingya-blog.vercel.app"],
	/** Base path of the Vercel Functions. */
	apiBase: "/api",
	/** localStorage key for the anonymous visitor id used for de-duplication. */
	visitorStorageKey: "firefly-visits-visitor-id",
	/** Pages that do not count as content views. */
	excludedPages: ["/stats/", "/404/"],
} as const;
