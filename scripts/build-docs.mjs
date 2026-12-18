// @ts-check
/**
 * Composes LuauDocs sites for every OpenLuau library defined in
 * `src/data/libraries.js` into `dist/<slug>/` and overlays any static
 * interactive tools (such as Ion's Benchmarks Explorer and Frame Inspector).
 */
import { execFileSync } from "node:child_process";
import { cp, rm, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LIBRARIES } from "../src/data/libraries.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const CACHE_DIR = join(ROOT, ".cache", "docs");
const IN_CI = Boolean(process.env.CF_PAGES || process.env.CI);

/**
 * @param {string} cmd
 * @param {string[]} args
 * @param {string} cwd
 */
function run(cmd, args, cwd) {
	console.log(`[docs] (${cwd}) $ ${cmd} ${args.join(" ")}`);
	execFileSync(cmd, args, {
		cwd,
		stdio: "inherit",
		env: process.env,
	});
}

/**
 * Resolve local or cloned source directory for a library.
 * @param {(typeof LIBRARIES)[number]} lib
 */
async function resolveRepoDir(lib) {
	const docs = lib.docs;
	if (!docs) return null;

	const envPath = docs.envOverride ? process.env[docs.envOverride] : undefined;
	if (envPath && existsSync(resolve(envPath))) {
		return resolve(envPath);
	}

	if (!IN_CI && docs.localSibling) {
		const sibling = resolve(ROOT, docs.localSibling);
		if (existsSync(join(sibling, "luaudocs.toml"))) {
			console.log(`[docs] using local sibling checkout: ${sibling}`);
			return sibling;
		}
	}

	const cloneDir = join(CACHE_DIR, lib.slug);
	if (existsSync(cloneDir)) {
		await rm(cloneDir, { recursive: true, force: true });
	}
	run(
		"git",
		["clone", "--depth", "1", "--branch", lib.branch, lib.repoGit, cloneDir],
		ROOT,
	);
	return cloneDir;
}

/** @param {string} filePath */
async function assertFile(filePath) {
	const s = await stat(filePath).catch(() => null);
	if (!s || !s.isFile() || s.size === 0) {
		throw new Error(`[docs] missing or empty required output: ${filePath}`);
	}
}

async function main() {
	for (const lib of LIBRARIES) {
		if (!lib.docs) continue;
		const repoDir = await resolveRepoDir(lib);
		if (!repoDir) continue;

		const docsDir = join(repoDir, ".luaudocs");
		const vitepressDist = join(docsDir, ".vitepress", "dist");
		const targetDir = join(DIST, lib.slug);

		// 1. Extract API & generate .luaudocs/package.json
		run(
			"npx",
			["--yes", "luaudocs@latest", "build", "--emit-only", "--url", lib.docs.url, "--strict"],
			repoDir,
		);

		// 2. Install VitePress inside .luaudocs/ with bun for fast Cloudflare Pages builds
		if (!existsSync(join(docsDir, "node_modules", "vitepress"))) {
			run("bun", ["install"], docsDir);
		}

		// 3. Build static VitePress output with base derived from lib.docs.url
		run(
			"npx",
			["--yes", "luaudocs@latest", "build", "--url", lib.docs.url, "--strict"],
			repoDir,
		);

		// 4. Copy into dist/<slug>/ and remove nested _headers (Pages reads root _headers only)
		await rm(targetDir, { recursive: true, force: true });
		await cp(vitepressDist, targetDir, { recursive: true });
		await rm(join(targetDir, "_headers"), { force: true });

		// 5. Overlay any static interactive tools (e.g. /ion/tools/benchmarks & /ion/tools/inspector)
		if (lib.docs.staticOverlay && lib.docs.overlayTarget) {
			const overlaySrc = resolve(ROOT, lib.docs.staticOverlay);
			const overlayDest = join(targetDir, lib.docs.overlayTarget);
			await cp(overlaySrc, overlayDest, { recursive: true });
		}

		// 6. Verify all required outputs exist
		for (const rel of lib.docs.requiredOutputs ?? []) {
			await assertFile(join(targetDir, rel));
		}
		console.log(`[docs] mounted ${lib.name} docs at dist/${lib.slug}/`);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
