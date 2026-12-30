import type { GamesConfig } from "@/types/config";

// Games 页面游戏清单 —— 在这里自行添加 / 修改游戏
//
// 写法：往 games 数组里加对象，只有 name 必填，其余字段都可省略，例如只写名称：
//   { name: "艾尔登法环" },
//
// 可选字段：
//   cover     封面图片。图片放到 public/games/ 目录下后填 "games/文件名.jpg"，也可以直接填图片链接；
//             不填时页面会自动生成带首字母的渐变色封面
//   status    游玩状态："playing" 在玩 / "completed" 已通关 / "backlog" 想玩 / "dropped" 搁置
//   platform  平台，字符串或数组："PC"、"Switch"、["PC", "PS5"]
//   rating    个人评分 0–10，如 9.5
//   hours     游玩时长（小时），如 120
//   year      发行年份，如 2022
//   note      一句话短评
//   link      相关链接（官网 / 商店页等），有值时点击卡片可跳转
//   tags      标签数组，如 ["动作", "开放世界"]
//
// 页面支持按名称/平台/标签/短评搜索；无封面时自动生成渐变首字封面

export const gamesConfig: GamesConfig = {
	title: "Games",
	games: [
		{ name: "三伏", cover: "games/covers/1880330.jpg" },
		{ name: "烟火", cover: "games/covers/1288310.jpg" },
		{ name: "你去死吧！多数表决死亡游戏", cover: "games/covers/2067780.jpg" },
		{ name: "杀死影子", cover: "games/covers/2660230.jpg" },
		{ name: "黄金像之谜", cover: "games/covers/1677770.jpg" },
		{ name: "异病侦探", cover: "games/covers/3432860.jpg" },
		{ name: "加利宅邸悬案", cover: "games/covers/3641000.jpg" },
		{ name: "Reanimal", cover: "games/covers/2129530.jpg" },
		{ name: "《我的世界：冒险者传说》", cover: "games/covers/mc-adventurer.jpg" },
		{ name: "《我的世界：方可梦》", cover: "games/covers/mc-cobblemon.jpg" },
		{ name: "《我的世界：炽白真形》", cover: "games/covers/mc-incandescent-verity.jpg" },
		{ name: "《我的世界：归路》", cover: "games/covers/mc-guilu.jpg" },
		{ name: "《我的世界：落幕曲》", cover: "games/covers/mc-closing-song.jpg" },
		// 示例（取消注释并改成你自己的游戏）：
		// { name: "艾尔登法环" },
		// {
		// 	name: "塞尔达传说：旷野之息",
		// 	status: "completed",
		// 	platform: "Switch",
		// 	rating: 9.5,
		// 	hours: 120,
		// 	year: 2017,
		// 	note: "开放世界的标杆之作。",
		// 	tags: ["开放世界", "冒险"],
		// },
	],
};
