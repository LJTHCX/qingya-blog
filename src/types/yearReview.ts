// 年终总结页面的数据结构（对应 src/data/year-review.json）

export interface ReviewSong {
	name: string;
	artist: string;
	cover: string;
	times: number;
	minutes?: number;
}

export interface ReviewArtist {
	name: string;
	pic: string;
	percent: string;
}

export interface ReviewMonthlyArtist {
	month: string;
	name: string;
	pic: string;
}

export interface ReviewSeasonSong {
	season: string;
	name: string;
	artist: string;
	cover: string;
}

export interface ReviewGenre {
	name: string;
	percent: string;
}

export interface ReviewKeyword {
	word: string;
	times: number;
}

export interface ReviewPersonaItem {
	topic: string;
	content: string;
	detail: string;
}

export interface ReviewPersona {
	age: number;
	desc: string;
	items: ReviewPersonaItem[];
	monthAge: number[];
}

export interface ReviewPeakDay {
	date: string;
	minutes: number;
	title: string;
	desc: string;
	content: string;
	bpm: number;
}

export interface ReviewQqMusic {
	nickname: string;
	listenHours: number;
	listenMinutes?: number;
	listenSeconds: number;
	songCount: number;
	listenDays: number | null;
	percentile: string;
	registerDate: string;
	devices: string[];
	firstListen?: ReviewSong & { date: string };
	nightSong?: ReviewSong & { date: string };
	topArtist?: ReviewArtist & { hours: number; rank: string };
	topSongs: ReviewSong[];
	topArtists: ReviewArtist[];
	monthlyArtists: ReviewMonthlyArtist[];
	seasons: ReviewSeasonSong[];
	genres?: ReviewGenre[];
	keywords: ReviewKeyword[];
	persona?: ReviewPersona;
	hourHeat?: number[][];
	peakDay?: ReviewPeakDay;
}

export interface ReviewBilibiliArea {
	area: string;
	score: number;
}

export interface ReviewBilibiliTag {
	tag: string;
	minutes: number;
}

export interface ReviewBilibiliUp {
	name: string;
	cover?: string;
	avatar?: string;
	date?: string;
	coins?: number;
	minutes?: number;
	days?: number;
	video?: string;
	views?: number;
	title?: string;
	times?: number;
	up?: string;
}

export interface ReviewBilibili {
	uname: string;
	uid: number;
	level: number;
	joinDate: string;
	visitDays: number;
	watchMinutes: number;
	topPercent: number;
	areas: ReviewBilibiliArea[];
	favArea: {
		name: string;
		minutes: number;
		beyond: number;
		loopTimes: number;
		loopTitle: string[];
		favUp: string;
		favCover: string;
	};
	tags: ReviewBilibiliTag[];
	topTag: { tag: string; minutes: number };
	topUp: ReviewBilibiliUp;
	mostRewatched: ReviewBilibiliUp;
	ogv: { title: string; minutes: number; cover: string };
	upInteractions: Record<string, number>;
	newLove: ReviewBilibiliUp;
	oldLove: ReviewBilibiliUp;
	maybeLove: ReviewBilibiliUp;
}

export interface ReviewYear {
	year: number;
	qqmusic: ReviewQqMusic;
	bilibili: ReviewBilibili | null;
	bilibiliAvailable: boolean;
}

export interface ReviewData {
	updatedAt: string;
	years: ReviewYear[];
}
