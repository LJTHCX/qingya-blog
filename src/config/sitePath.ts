/**
 * GitHub Pages 项目站点的部署子路径。
 * 修改站点部署位置时，请同时更新 siteConfig.ts 里的 site_url。
 */
export const BASE_PATH = "/qingya-blog/";

/** 为站内绝对路径补上部署子路径，例如 /archive/ → /qingya-blog/archive/。 */
export function withBase(path = ""): string {
	return `${BASE_PATH}${String(path).replace(/^\/+/, "")}`;
}
