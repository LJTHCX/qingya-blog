import { createStatsHandler } from "../lib/visits-http.js";
import { defaultVisitsStore } from "../lib/visits-store.js";

const handler = createStatsHandler(defaultVisitsStore);

export async function GET(request) {
	return handler(request);
}
