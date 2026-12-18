// @ts-check
import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";

const SITE = "https://openluau.org";

/**
 * Normalize root `<loc>` in @astrojs/sitemap so it always matches canonical `/`.
 * @returns {import("astro").AstroIntegration}
 */
function sitemapRootTrailingSlash() {
	return {
		name: "openluau:sitemap-root-trailing-slash",
		hooks: {
			"astro:build:done": async ({ dir }) => {
				const outDir = fileURLToPath(dir);
				const chunks = (await readdir(outDir)).filter((name) =>
					/^sitemap-\d+\.xml$/.test(name),
				);
				const bare = `<loc>${SITE}</loc>`;
				const slashed = `<loc>${SITE}/</loc>`;
				let roots = 0;
				await Promise.all(
					chunks.map(async (name) => {
						const file = new URL(name, dir);
						const xml = await readFile(file, "utf8");
						const bareHits = xml.split(bare).length - 1;
						roots += bareHits + xml.split(slashed).length - 1;
						if (bareHits) {
							await writeFile(file, xml.replaceAll(bare, slashed), "utf8");
						}
					}),
				);
				if (roots !== 1) {
					throw new Error(
						`sitemapRootTrailingSlash: expected 1 root entry, found ${roots}`,
					);
				}
			},
		},
	};
}

/**
 * Build-time guard checking required static outputs and zero external runtime
 * font/CDN dependencies.
 * @returns {import("astro").AstroIntegration}
 */
function assertStaticGuards() {
	return {
		name: "openluau:static-guards",
		hooks: {
			"astro:build:done": async ({ dir, logger }) => {
				const outDir = fileURLToPath(dir);
				const files = await readdir(outDir, { recursive: true });
				const required = [
					"index.html",
					"privacy.html",
					"404.html",
					"_headers",
					"robots.txt",
					"llms.txt",
					"sitemap-index.xml",
				];
				for (const req of required) {
					if (!files.includes(req)) {
						throw new Error(`static-guards: missing dist/${req}`);
					}
				}
				for (const rel of files) {
					if (!rel.endsWith(".html")) continue;
					const html = await readFile(new URL(rel, dir), "utf8");
					if (/https:\/\/fonts\.(?:googleapis|gstatic)\.com/i.test(html)) {
						throw new Error(`static-guards: external Google Fonts link in ${rel}`);
					}
					if (/discord\.gg/i.test(html)) {
						throw new Error(`static-guards: unexpected Discord link in ${rel}`);
					}
				}
				logger.info("verified static outputs, zero external fonts, and clean links");
			},
		},
	};
}

export default defineConfig({
	site: SITE,
	fonts: [
		{
			provider: fontProviders.local(),
			name: "Google Sans Flex",
			cssVariable: "--font-sans",
			fallbacks: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
			display: "swap",
			options: {
				variants: [
					{
						src: ["./src/assets/fonts/google-sans-flex-vf.woff2"],
						weight: "400 850",
						style: "normal",
					},
				],
			},
		},
		{
			provider: fontProviders.local(),
			name: "Fira Code",
			cssVariable: "--font-mono",
			fallbacks: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
			display: "swap",
			options: {
				variants: [
					{
						src: ["./src/assets/fonts/fira-code-vf.woff2"],
						weight: "300 700",
						style: "normal",
					},
				],
			},
		},
	],
	build: {
		format: "file",
	},
	vite: {
		build: {
			cssTarget: ["chrome111", "firefox115", "safari16.4"],
		},
	},
	integrations: [sitemap(), sitemapRootTrailingSlash(), assertStaticGuards()],
});
