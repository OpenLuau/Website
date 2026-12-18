// @ts-check
import { createHighlighter } from "shiki";

const THEME = {
	name: "openluau-semantic",
	type: "dark",
	colors: {
		"editor.foreground": "var(--bone)",
		"editor.background": "transparent",
	},
	tokenColors: [
		{
			scope: ["comment", "punctuation.definition.comment"],
			settings: { foreground: "var(--syn-comment)" },
		},
		{
			scope: [
				"keyword",
				"storage.type",
				"storage.modifier",
				"keyword.control",
				"keyword.operator.logical",
			],
			settings: { foreground: "var(--syn-kw)" },
		},
		{
			scope: ["string", "punctuation.definition.string"],
			settings: { foreground: "var(--syn-str)" },
		},
		{
			scope: ["constant.numeric", "constant.language"],
			settings: { foreground: "var(--syn-num)" },
		},
		{
			scope: [
				"entity.name.function",
				"support.function",
				"meta.function-call",
			],
			settings: { foreground: "var(--syn-fn)" },
		},
		{
			scope: ["entity.name.type", "support.type", "support.class"],
			settings: { foreground: "var(--syn-type)" },
		},
	],
};

let highlighterPromise;

/**
 * Highlight Luau code at build time using CSS custom properties so the output
 * adapts seamlessly between light and dark themes with zero client JS.
 * @param {string} source
 */
export async function highlightLuau(source) {
	if (!highlighterPromise) {
		highlighterPromise = createHighlighter({
			themes: [THEME],
			langs: ["luau"],
		});
	}
	const hl = await highlighterPromise;
	return hl.codeToHtml(source.trimEnd(), {
		lang: "luau",
		theme: THEME.name,
	});
}
