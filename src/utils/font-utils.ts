// 站点字体切换（右上角显示设置面板中的「字体」选项）
// 运行时按需加载远程字体并应用到 body，不依赖构建期 FontManager

export type SiteFontOption = {
	id: string;
	label: string;
	/** 预览/应用用的 font-family 栈 */
	stack: string;
	/** 需要动态加载的远程字体样式表 */
	cssUrl?: string;
};

export const FONT_STORAGE_KEY = "siteFont";

/** 默认字体：楷体 */
export const DEFAULT_SITE_FONT = "kai";

export const FONT_OPTIONS: SiteFontOption[] = [
	{
		id: "kai",
		label: "楷体",
		stack: '"Kaiti SC", "KaiTi", "STKaiti", "BiauKai", "LXGW WenKai", serif',
	},
	{
		id: "wenkai",
		label: "霞鹜文楷",
		stack: '"LXGW WenKai", "Kaiti SC", KaiTi, STKaiti, serif',
		cssUrl:
			"https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-regular.css",
	},
	{
		id: "system",
		label: "系统字体",
		stack:
			'"Roboto", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
	},
	{
		id: "misans",
		label: "MiSans",
		stack: '"MiSans", "PingFang SC", "Microsoft YaHei", sans-serif',
		cssUrl:
			"https://unpkg.com/misans@4.1.0/lib/Normal/MiSans-Regular.min.css",
	},
	{
		id: "serif",
		label: "宋体",
		stack: '"Noto Serif SC", "Source Han Serif SC", "Songti SC", SimSun, serif',
	},
	{
		id: "mono",
		label: "等宽",
		stack: '"JetBrains Mono Variable", "Cascadia Code", Consolas, monospace',
	},
];

export function getStoredSiteFont(): string {
	if (typeof window === "undefined" || !window.localStorage) {
		return DEFAULT_SITE_FONT;
	}
	try {
		const stored = window.localStorage.getItem(FONT_STORAGE_KEY);
		return stored && FONT_OPTIONS.some((font) => font.id === stored)
			? stored
			: DEFAULT_SITE_FONT;
	} catch {
		return DEFAULT_SITE_FONT;
	}
}

export function applySiteFont(id: string): void {
	if (typeof document === "undefined") return;
	const option =
		FONT_OPTIONS.find((font) => font.id === id) ||
		FONT_OPTIONS.find((font) => font.id === DEFAULT_SITE_FONT) ||
		FONT_OPTIONS[0];
	const root = document.documentElement;

	if (
		option.cssUrl &&
		!document.querySelector(`link[data-site-font="${option.id}"]`)
	) {
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = option.cssUrl;
		link.dataset.siteFont = option.id;
		document.head.appendChild(link);
	}

	root.dataset.siteFont = option.id;
	root.style.setProperty("--site-font-family", option.stack);
}

export function setSiteFont(id: string): void {
	try {
		window.localStorage.setItem(FONT_STORAGE_KEY, id);
	} catch {
		// 忽略隐私模式等存储失败
	}
	applySiteFont(id);
}
