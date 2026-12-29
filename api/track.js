import { createTrackHandler } from "../lib/visits-http.js";
import { defaultVisitsStore } from "../lib/visits-store.js";

const handler = createTrackHandler(defaultVisitsStore);

export async function POST(request) {
	return handler(request);
}
