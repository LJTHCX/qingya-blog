export type Book = {
	title: string;
	author: string;
	// 封面图片（相对于 public 目录，或完整外链）
	cover?: string;
	// 原书页面链接
	link?: string;
	// 备注：收录合集、原名等
	note?: string;
};

export type BooksConfig = {
	// 页面标题
	title?: string;
	// 页面描述
	description?: string;
	// 书单
	books: Book[];
};

export const booksConfig: BooksConfig = {
	title: "书库",
	description: "一些看过的小说、漫画与画集",
	books: [
		{
			title: "千里江山图",
			author: "孙甘露",
			cover: "books/covers/01.jpg",
			link: "https://book.douban.com/subject/35897992/",
		},
		{
			title: "雪国",
			author: "川端康成",
			cover: "books/covers/02.jpg",
			link: "https://book.douban.com/subject/24736899/",
		},
		{
			title: "古都",
			author: "川端康成",
			cover: "books/covers/03.jpg",
			link: "https://book.douban.com/subject/36136051/",
		},
		{
			title: "罗生门",
			author: "芥川龙之介",
			cover: "books/covers/04.jpg",
			link: "https://book.douban.com/subject/26627837/",
		},
		{
			title: "世界上的迷路者",
			author: "余华",
			cover: "books/covers/05.jpg",
			link: "https://book.douban.com/subject/37146426/",
		},
		{
			title: "窄门",
			author: "安德烈·纪德",
			cover: "books/covers/06.jpg",
			link: "https://book.douban.com/subject/35092874/",
		},
		{
			title: "满是空虚之物",
			author: "Avogado6",
			cover: "books/covers/07.jpg",
			link: "https://book.douban.com/subject/35063947/",
		},
		{
			title: "满是温柔的土地上",
			author: "Avogado6",
			cover: "books/covers/08.jpg",
			link: "https://book.douban.com/subject/35459622/",
		},
		{
			title: "上映",
			author: "Avogado6",
			cover: "books/covers/09.jpg",
			link: "https://book.douban.com/subject/37118761/",
		},
		{
			title: "秘密",
			author: "Avogado6",
			cover: "books/covers/10.jpg",
			link: "https://book.douban.com/subject/37359334/",
			note: "全名《秘密：秘密收藏家》",
		},
		{
			title: "愿你幸福",
			author: "Avogado6",
			cover: "books/covers/11.jpg",
			link: "https://book.douban.com/subject/37854740/",
		},
		{
			title: "月亮照中天",
			author: "闵芝萍",
			cover: "books/covers/12.jpg",
			link: "https://book.douban.com/subject/34954176/",
			note: "收录于《2019中国年度短篇小说》",
		},
		{
			title: "不可能死去的人",
			author: "鲁敏",
			cover: "books/covers/13.jpg",
			link: "https://book.douban.com/subject/37379650/",
		},
		{
			title: "九三年",
			author: "肖江虹",
			cover: "books/covers/14.jpg",
			link: "https://book.douban.com/subject/36709449/",
			note: "收录于《2023年中国短篇小说精选》",
		},
		{
			title: "夜空",
			author: "刘汀",
			cover: "books/covers/15.jpg",
			link: "https://book.douban.com/subject/36709449/",
			note: "收录于《2023年中国短篇小说精选》",
		},
		{
			title: "夜游神",
			author: "史玥琦",
			cover: "books/covers/16.jpg",
			link: "https://book.douban.com/subject/37383667/",
		},
		{
			title: "虞公山",
			author: "徐则臣",
			cover: "books/covers/17.jpg",
			link: "https://book.douban.com/subject/35377793/",
			note: "收录于《收获文学榜2020中短篇小说》",
		},
		{
			title: "川端康成自传",
			author: "川端康成",
			cover: "books/covers/18.jpg",
			link: "https://book.douban.com/subject/1031385/",
			note: "即《独影自命》",
		},
		{
			title: "命运·文在寅自传",
			author: "文在寅",
			cover: "books/covers/19.jpg",
			link: "https://book.douban.com/subject/27607225/",
			note: "豆瓣条目《命运》",
		},
		{
			title: "经营未来：李明博自传",
			author: "李明博",
			cover: "books/covers/20.jpg",
			link: "https://book.douban.com/subject/3020605/",
			note: "豆瓣条目《经营未来》",
		},
		{
			title: "乞力马扎罗的雪",
			author: "海明威",
			cover: "books/covers/21.jpg",
			link: "https://book.douban.com/subject/26881227/",
		},
		{
			title: "白象似的群山",
			author: "海明威",
			cover: "books/covers/22.jpg",
			link: "https://book.douban.com/subject/26641211/",
		},
		{
			title: "雨中的猫",
			author: "海明威",
			cover: "books/covers/23.jpg",
			link: "https://book.douban.com/subject/35378071/",
		},
		{
			title: "杀手",
			author: "海明威",
			cover: "books/covers/24.jpg",
			link: "https://book.douban.com/subject/30208087/",
			note: "收录于《海明威短篇小说选》",
		},
		{
			title: "印第安人营地",
			author: "海明威",
			cover: "books/covers/25.jpg",
			link: "https://book.douban.com/subject/37509051/",
		},
		{
			title: "暴风劫",
			author: "海明威",
			cover: "books/covers/26.jpg",
			link: "https://book.douban.com/subject/33657453/",
			note: "收录于《海明威短篇小说全集》",
		},
		{
			title: "一个干净明亮的地方",
			author: "海明威",
			cover: "books/covers/27.jpg",
			link: "https://book.douban.com/subject/35929450/",
		},
		{
			title: "小径分岔的花园",
			author: "博尔赫斯",
			cover: "books/covers/28.jpg",
			link: "https://book.douban.com/subject/1418058/",
		},
	],
};
