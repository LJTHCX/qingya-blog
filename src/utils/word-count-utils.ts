/**
 * Count Chinese characters and English letters in Markdown text, ignoring
 * fenced/inline code. Shared by the site statistics sidebar and /stats/.
 */
export function countPostWords(markdown?: string | null): number {
	if (!markdown) return 0;

	const text = markdown
		.replace(/```[\s\S]*?```/g, "") // remove fenced code blocks
		.replace(/`[^`]*`/g, "") // remove inline code
		.replace(/\s+/g, " ")
		.trim();

	const chineseChars = text.match(/[\u4e00-\u9fa5]/g) || [];
	const englishChars = text.match(/[a-zA-Z]/g) || [];
	return chineseChars.length + englishChars.length;
}
