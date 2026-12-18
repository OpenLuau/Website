// @ts-check
// Allowlisted build-time benchmark SVG loader & theme-aware CSS scoper.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const ALLOWED_TAGS = new Set([
	"svg",
	"defs",
	"style",
	"title",
	"desc",
	"g",
	"lineargradient",
	"radialgradient",
	"stop",
	"clippath",
	"mask",
	"pattern",
	"rect",
	"line",
	"path",
	"circle",
	"ellipse",
	"polygon",
	"polyline",
	"text",
	"tspan",
]);

/**
 * Vet raw SVG markup against a strict tag/attribute allowlist and scope its
 * internal classes + `<defs>` IDs so it adapts cleanly to dark & light themes.
 * @param {string} raw
 * @param {string} id
 */
function sanitizeAndScopeChart(raw, id) {
	const trimmed = raw.trim();
	if (!trimmed.startsWith("<svg") || !trimmed.endsWith("</svg>")) {
		throw new Error(`chart ${id}: expected standalone <svg>...</svg>`);
	}
	if (/<script\b|javascript:|\son[a-z]+\s*=/i.test(trimmed)) {
		throw new Error(`chart ${id}: disallowed script or event handler`);
	}
	for (const [, tag] of trimmed.matchAll(/<\/?([a-zA-Z][\w-]*)\b/g)) {
		if (!ALLOWED_TAGS.has(tag.toLowerCase())) {
			throw new Error(`chart ${id}: disallowed tag <${tag}>`);
		}
	}

	const prefix = `ol-chart-${id}`;
	const scope = `.${prefix}`;

	// Namespace defs IDs and url(#...) references
	const ids = new Set();
	for (const [, found] of trimmed.matchAll(/\bid="([^"]+)"/g)) {
		ids.add(found);
	}
	let svg = trimmed;
	for (const orig of ids) {
		const next = `${prefix}-${orig}`;
		svg = svg
			.replaceAll(`id="${orig}"`, `id="${next}"`)
			.replaceAll(`url(#${orig})`, `url(#${next})`);
	}

	// Scope embedded <style> rules and bind dark/light rules to our site's theme tokens
	svg = svg.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/i, (_m, css) => {
		const darkMarker = "@media (prefers-color-scheme:dark){";
		const idx = css.indexOf(darkMarker);
		const lightPart = idx >= 0 ? css.slice(0, idx) : css;
		const darkPart =
			idx >= 0 ? css.slice(idx + darkMarker.length).replace(/\}\s*$/, "") : "";

		/** @param {string} block @param {string} selPrefix */
		const scopeBlock = (block, selPrefix) =>
			block.replace(/([^{}]+)\{([^{}]+)\}/g, (_r, sels, body) => {
				const scoped = sels
					.split(",")
					.map((s) => `${selPrefix} ${s.trim()}`)
					.join(",");
				return `${scoped}{${body}}`;
			});

		// Site default is dark; system light or toggled light swaps to light palette.
		const darkDefault = scopeBlock(lightPart, scope) + scopeBlock(darkPart, scope);
		const lightOverrides =
			`${scope} .bg{fill:var(--surface-low)}` +
			`${scope} .plotbg{fill:var(--surface-container);stroke:var(--line)}` +
			`${scope} .tt{fill:var(--bone)}` +
			`${scope} .tm{fill:var(--ash)}` +
			`${scope} .tl{fill:var(--bone)}` +
			`${scope} .grid{stroke:var(--line)}` +
			`${scope} .gridkey{stroke:var(--line-2)}`;
		const darkOverrides =
			`${scope} .bg{fill:var(--surface-low)}` +
			`${scope} .plotbg{fill:var(--surface-container);stroke:var(--line)}` +
			`${scope} .tt{fill:var(--bone)}` +
			`${scope} .tm{fill:var(--ash)}` +
			`${scope} .tl{fill:var(--bone)}` +
			`${scope} .grid{stroke:var(--line)}` +
			`${scope} .gridkey{stroke:var(--line-2)}`;

		return `<style>${darkDefault}${darkOverrides}@media (prefers-color-scheme:light){${lightOverrides}}:root:has(#theme-toggle:checked) ${lightOverrides.replaceAll(scope, scope)}@media (prefers-color-scheme:light){:root:has(#theme-toggle:checked) ${darkOverrides.replaceAll(scope, scope)}}</style>`;
	});

	// Make responsive width/height while preserving viewBox
	const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
	const width = vb ? Number(vb[1]) : 960;
	const height = vb ? Number(vb[2]) : 408;
	svg = svg.replace(
		/^<svg\b/,
		`<svg class="${prefix} bench-svg"`,
	);

	return { svg, width, height, className: prefix };
}

/**
 * Load a benchmark SVG from its remote allowlisted URL (or committed snapshot).
 * @param {{ id: string, url: string, snapshotPath: string }} spec
 */
export async function loadBenchChart(spec) {
	const offline =
		process.env.OFFLINE_SNAPSHOTS === "1" || import.meta.env.DEV;
	let raw;
	if (offline) {
		raw = await readFile(resolve(spec.snapshotPath), "utf8");
	} else {
		try {
			const res = await fetch(spec.url, {
				headers: { "User-Agent": "openluau.org-build" },
			});
			if (!res.ok) throw new Error(`HTTP ${res.status} for ${spec.url}`);
			raw = await res.text();
			if (process.env.WRITE_SNAPSHOTS === "1") {
				await writeFile(resolve(spec.snapshotPath), raw, "utf8");
			}
		} catch (err) {
			if (process.env.FAIL_ON_FETCH === "1") throw err;
			raw = await readFile(resolve(spec.snapshotPath), "utf8");
		}
	}
	return sanitizeAndScopeChart(raw, spec.id);
}
