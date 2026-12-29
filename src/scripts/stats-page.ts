import { visitStatsConfig } from "@/config/visitStatsConfig";
import { url } from "@/utils/url-utils";

interface StatsPage {
	path: string;
	title: string;
	views: number;
}

interface StatsDay {
	date: string;
	views: number;
	visitors: number;
}

interface StatsPayload {
	totalViews: number;
	totalVisitors: number;
	today: { date: string; views: number; visitors: number };
	pages: StatsPage[];
	trend: StatsDay[];
	startedAt: string | null;
	updatedAt: string | null;
}

class StatsLoadError extends Error {}

const NUMBER_FORMAT = new Intl.NumberFormat("zh-CN");
const DATE_TIME_FORMAT = new Intl.DateTimeFormat("zh-CN", {
	timeZone: "Asia/Shanghai",
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	hour12: false,
});

function toCount(value: unknown): number {
	const number = typeof value === "number" ? value : Number(value);
	return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

function parsePayload(raw: unknown): StatsPayload {
	const data =
		raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
	const todayRaw =
		data.today && typeof data.today === "object"
			? (data.today as Record<string, unknown>)
			: {};
	const pagesRaw = Array.isArray(data.pages) ? data.pages : [];
	const trendRaw = Array.isArray(data.trend) ? data.trend : [];

	const pages = pagesRaw
		.filter(
			(page): page is Record<string, unknown> =>
				Boolean(page) && typeof page === "object",
		)
		.map((page) => ({
			path: typeof page.path === "string" ? page.path : "/",
			title: typeof page.title === "string" ? page.title : "",
			views: toCount(page.views),
		}))
		.filter((page) => page.views > 0)
		.slice(0, 10);

	const trend = trendRaw
		.filter(
			(day): day is Record<string, unknown> =>
				Boolean(day) && typeof day === "object",
		)
		.map((day) => ({
			date: typeof day.date === "string" ? day.date : "",
			views: toCount(day.views),
			visitors: toCount(day.visitors),
		}))
		.filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))
		.sort((a, b) => a.date.localeCompare(b.date))
		.slice(-7);

	return {
		totalViews: toCount(data.totalViews),
		totalVisitors: toCount(data.totalVisitors),
		today: {
			date: typeof todayRaw.date === "string" ? todayRaw.date : "",
			views: toCount(todayRaw.views),
			visitors: toCount(todayRaw.visitors),
		},
		pages,
		trend,
		startedAt: typeof data.startedAt === "string" ? data.startedAt : null,
		updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : null,
	};
}

function formatNumber(value: number): string {
	return NUMBER_FORMAT.format(value);
}

function formatDateTime(value: string | null): string {
	if (!value) return "—";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return DATE_TIME_FORMAT.format(date);
}

function parseDateKey(dateKey: string): { month: number; day: number } | null {
	const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(dateKey);
	if (!match) return null;
	return { month: Number(match[1]), day: Number(match[2]) };
}

function formatDayLabel(dateKey: string): string {
	const parsed = parseDateKey(dateKey);
	return parsed ? `${parsed.month}月${parsed.day}日` : dateKey;
}

function formatShortDate(dateKey: string): string {
	const parsed = parseDateKey(dateKey);
	return parsed ? `${parsed.month}/${parsed.day}` : dateKey;
}

function decodePath(path: string): string {
	try {
		return decodeURIComponent(path);
	} catch {
		return path;
	}
}

function displayTitle(page: StatsPage): string {
	const title = page.title.trim();
	if (title) return title;
	if (page.path === "/") return "首页";
	const decoded = decodePath(page.path).replace(/^\/+|\/+$/g, "");
	return decoded || page.path;
}

function setText(root: HTMLElement, selector: string, text: string): void {
	const element = root.querySelector<HTMLElement>(selector);
	if (element) element.textContent = text;
}

function renderTrend(root: HTMLElement, data: StatsPayload): void {
	const container = root.querySelector<HTMLElement>("[data-visits-trend]");
	if (!container) return;

	const trend = data.trend;
	const weekTotal = trend.reduce((sum, day) => sum + day.views, 0);
	setText(root, "[data-visits-week-views]", formatNumber(weekTotal));

	const chart = document.createElement("div");
	chart.className = "flex items-end gap-1.5 sm:gap-3";
	chart.setAttribute("role", "img");
	chart.setAttribute(
		"aria-label",
		`近 ${trend.length} 天页面浏览量共 ${weekTotal} 次`,
	);

	if (trend.length === 0) {
		const empty = document.createElement("p");
		empty.className =
			"py-12 text-center text-sm text-neutral-400 dark:text-neutral-500";
		empty.textContent = "暂无趋势数据";
		container.replaceChildren(empty);
		return;
	}

	const maxViews = Math.max(1, ...trend.map((day) => day.views));

	for (const day of trend) {
		const column = document.createElement("div");
		column.className = "flex min-w-0 flex-1 flex-col items-center gap-2";

		const count = document.createElement("span");
		count.className =
			"text-[11px] font-semibold tabular-nums text-neutral-600 dark:text-neutral-300";
		count.textContent = formatNumber(day.views);

		const barArea = document.createElement("div");
		barArea.className = "flex h-28 w-full items-end justify-center sm:h-36";

		const bar = document.createElement("div");
		const isToday = day.date === data.today.date;
		bar.className =
			"w-full max-w-[2.25rem] rounded-t-md bg-(--primary) transition-all duration-500 " +
			(day.views === 0 ? "opacity-20" : isToday ? "opacity-100" : "opacity-55");
		bar.style.height =
			day.views > 0
				? `${Math.max(6, Math.round((day.views / maxViews) * 100))}%`
				: "3px";
		barArea.appendChild(bar);

		const label = document.createElement("span");
		label.className =
			"whitespace-nowrap text-[11px] text-neutral-400 dark:text-neutral-500";
		label.textContent = isToday ? "今天" : formatShortDate(day.date);

		const tooltip = `${formatDayLabel(day.date)}：浏览 ${formatNumber(day.views)} 次 · 访客 ${formatNumber(day.visitors)} 人`;
		column.title = tooltip;
		column.append(count, barArea, label);
		chart.appendChild(column);
	}

	container.replaceChildren(chart);
}

function renderPages(root: HTMLElement, data: StatsPayload): void {
	const list = root.querySelector<HTMLElement>("[data-visits-pages]");
	if (!list) return;
	list.replaceChildren();

	if (data.pages.length === 0) {
		const empty = document.createElement("li");
		empty.className =
			"py-10 text-center text-sm text-neutral-400 dark:text-neutral-500";
		empty.textContent = "还没有访问记录，等第一位访客到来吧。";
		list.appendChild(empty);
		return;
	}

	const maxViews = Math.max(1, data.pages[0]?.views ?? 1);

	data.pages.forEach((page, index) => {
		const item = document.createElement("li");
		item.className =
			"flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-(--btn-plain-bg-hover)";

		const rank = document.createElement("span");
		rank.className =
			"mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold " +
			(index < 3
				? "bg-(--primary)/15 text-(--primary)"
				: "bg-(--btn-regular-bg) text-neutral-500 dark:text-neutral-400");
		rank.textContent = String(index + 1);

		const body = document.createElement("div");
		body.className = "min-w-0 flex-1";

		const row = document.createElement("div");
		row.className = "flex items-baseline justify-between gap-3";

		const title = document.createElement("span");
		title.className =
			"min-w-0 truncate text-sm font-medium text-neutral-800 dark:text-neutral-100";
		title.textContent = displayTitle(page);
		title.title = displayTitle(page);

		const views = document.createElement("span");
		views.className =
			"shrink-0 text-sm font-semibold tabular-nums text-(--primary)";
		views.textContent = formatNumber(page.views);
		row.append(title, views);

		const path = document.createElement("p");
		const readablePath = decodePath(page.path);
		path.className =
			"mt-1 truncate text-xs text-neutral-400 dark:text-neutral-500";
		path.textContent = readablePath;
		path.title = readablePath;

		const track = document.createElement("div");
		track.className =
			"mt-2 h-1.5 w-full overflow-hidden rounded-full bg-(--btn-regular-bg)";

		const fill = document.createElement("div");
		fill.className =
			"h-full rounded-full bg-(--primary) transition-all duration-500";
		fill.style.width = `${Math.max(4, Math.round((page.views / maxViews) * 100))}%`;
		track.appendChild(fill);

		body.append(row, path, track);
		item.append(rank, body);
		list.appendChild(item);
	});
}

function renderStats(root: HTMLElement, raw: unknown): void {
	const data = parsePayload(raw);

	setText(root, '[data-stat="totalViews"]', formatNumber(data.totalViews));
	setText(
		root,
		'[data-stat="totalVisitors"]',
		formatNumber(data.totalVisitors),
	);
	setText(root, '[data-stat="todayViews"]', formatNumber(data.today.views));
	setText(
		root,
		'[data-stat="todayVisitors"]',
		formatNumber(data.today.visitors),
	);
	setText(root, "[data-visits-today-date]", formatDayLabel(data.today.date));
	setText(root, "[data-visits-updated]", formatDateTime(data.updatedAt));
	setText(root, "[data-visits-started]", formatDateTime(data.startedAt));

	renderTrend(root, data);
	renderPages(root, data);
}

export function initStatsPage(): void {
	const root = document.querySelector<HTMLElement>("[data-visits-panel]");
	if (!root || root.dataset.visitsInitialized === "true") return;
	const panel: HTMLElement = root;
	root.dataset.visitsInitialized = "true";

	const loading = root.querySelector<HTMLElement>("[data-visits-loading]");
	const errorBox = root.querySelector<HTMLElement>("[data-visits-error]");
	const errorMessage = root.querySelector<HTMLElement>(
		"[data-visits-error-message]",
	);
	const content = root.querySelector<HTMLElement>("[data-visits-content]");
	const retryButtons = Array.from(
		root.querySelectorAll<HTMLButtonElement>("[data-visits-retry]"),
	);
	const refreshButton = root.querySelector<HTMLButtonElement>(
		"[data-visits-refresh]",
	);
	let hasRendered = false;

	function setHidden(element: HTMLElement | null, hidden: boolean): void {
		if (!element) return;
		if (hidden) element.setAttribute("hidden", "");
		else element.removeAttribute("hidden");
	}

	function showLoading(): void {
		setHidden(loading, false);
		setHidden(errorBox, true);
		setHidden(content, true);
	}

	function showError(message: string): void {
		if (errorMessage) errorMessage.textContent = message;
		setHidden(loading, true);
		setHidden(errorBox, false);
		setHidden(content, true);
	}

	function showContent(): void {
		setHidden(loading, true);
		setHidden(errorBox, true);
		setHidden(content, false);
	}

	function setBusy(busy: boolean): void {
		for (const button of retryButtons) button.disabled = busy;
		if (refreshButton) refreshButton.disabled = busy;
	}

	if (
		!(visitStatsConfig.allowedHosts as readonly string[]).includes(
			window.location.hostname,
		)
	) {
		showError(
			"访问统计仅在正式站点域名（7a7a68.xyz / www.7a7a68.xyz）上启用。本地开发与预览部署不会记录访问，也无法读取线上数据。",
		);
		return;
	}

	async function load(isRefresh: boolean): Promise<void> {
		if (!isRefresh || !hasRendered) showLoading();
		setBusy(true);
		if (content) content.setAttribute("aria-busy", "true");

		try {
			const response = await fetch(url(`${visitStatsConfig.apiBase}/stats`), {
				headers: { Accept: "application/json" },
				cache: "no-store",
				credentials: "omit",
			});

			let payload: unknown = null;
			try {
				payload = await response.json();
			} catch {
				payload = null;
			}

			if (!response.ok) {
				const code = (payload as { error?: string } | null)?.error;
				if (response.status === 503 && code === "not_configured") {
					throw new StatsLoadError(
						"统计存储尚未连接，重新部署后即可开始记录访问。",
					);
				}
				throw new StatsLoadError("访问数据暂时无法加载，请稍后重试。");
			}

			renderStats(panel, payload);
			hasRendered = true;
			showContent();
		} catch (error) {
			showError(
				error instanceof StatsLoadError
					? error.message
					: "访问数据暂时无法加载，请检查网络后重试。",
			);
		} finally {
			setBusy(false);
			if (content) content.removeAttribute("aria-busy");
		}
	}

	for (const button of retryButtons) {
		button.addEventListener("click", () => void load(false));
	}
	refreshButton?.addEventListener("click", () => void load(true));

	void load(false);
}
