/**
 * 站点部署根路径。当前通过 Vercel 自定义域名 7a7a68.xyz 部署在根目录。
 * 修改站点部署位置时，请同时更新 siteConfig.ts 里的 site_url 和 Vercel 的域名设置。
 */
export const BASE_PATH = "/";

/** 为站内绝对路径补上部署子路径，例如 /archive/ → /archive/。 */
export function withBase(path = ""): string {
	return `${BASE_PATH}${String(path).replace(/^\/+/, "")}`;
}
