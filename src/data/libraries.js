// @ts-check
/**
 * Declarative manifest of public OpenLuau libraries.
 * Adding a new public OpenLuau project registers it on the homepage and, when
 * `docs` is set, mounts its LuauDocs build into `dist/<slug>/`.
 */

export const SITE_URL = "https://openluau.org";
export const ORG_NAME = "OpenLuau";
export const ORG_GITHUB = "https://github.com/OpenLuau";

export const LIBRARIES = [
	{
		slug: "ion",
		name: "Ion",
		repo: "OpenLuau/Ion",
		repoUrl: "https://github.com/OpenLuau/Ion",
		repoGit: "https://github.com/OpenLuau/Ion.git",
		branch: "main",
		summary:
			"Type-safe binary networking for Roblox and Luau. Define channels once in Luau for inferred client and server calls, automatic Heartbeat batching, and atomic server validation, with an optional wire-identical AOT compiler.",
		details:
			"Each network shares one RemoteEvent and one UnreliableRemoteEvent. Client buffers are validated from byte 0 to the end before any listener runs, and Ion.soa and Ion.delta shrink snapshot traffic without hand-written bitpackers.",
		mark: "/img/ion-mark.svg",
		accent: "#0088FF",
		language: "Luau",
		license: "MIT",
		version: "v0.2",
		docsUrl: "/ion/",
		apiUrl: "/ion/api/Ion",
		benchmarksGuideUrl: "/ion/guide/benchmarks",
		tools: [
			{ label: "Benchmarks Explorer", href: "/ion/tools/benchmarks/" },
			{ label: "Frame Inspector", href: "/ion/tools/inspector/" },
		],
		docs: {
			url: "https://openluau.org/ion",
			localSibling: "../ion",
			envOverride: "ION_DIR",
			staticOverlay: "src/assets/ion-tools",
			overlayTarget: "tools",
			requiredOutputs: [
				"index.html",
				"api/index.html",
				"api/Ion.html",
				"guide/getting-started.html",
				"guide/benchmarks.html",
				"sitemap.xml",
				"llms.txt",
				"docmodel.json",
				"tools/benchmarks/index.html",
				"tools/inspector/index.html",
			],
		},
		benchChart: {
			id: "ion-track-a",
			url: "https://raw.githubusercontent.com/OpenLuau/Ion/assets/chart-small.svg",
			snapshotPath: "src/assets/ion-chart-small.svg",
		},
		facts: [
			{
				label: "2 bytes",
				text: '"Dash" cast payload before Roblox transport overhead',
			},
			{
				label: "6 bytes",
				text: "CoW delta patch for 1 changed NPC out of 100 (301 B full)",
			},
			{
				label: "0 / 600",
				text: "Leaked callbacks on malformed hostile client frames",
			},
		],
		codeFilename: "ReplicatedStorage/Net.luau",
		code: `--!strict
local Ion = require(script.Parent.Ion)

local Ability = Ion.enum({
\tDash = true,
\tShield = true,
})

return Ion.net("Combat", {
\tCast = Ion.toServer(Ability),
\tCooldown = Ion.toClient(Ability, Ion.u8),
})

-- Net.Cast.send("Dash") -> 2 B before transport
-- "Dahs" fails Luau New Solver before Play.`,
		waveMedia: {
			video: "/media/ion/ion-wave.webm",
			poster: "/media/ion/ion-wave-poster.jpg",
			caption:
				"1,024 integer heights sent at 20 Hz in Studio: 189.2 KB/s with a number table, 21.7 KB/s with Ion.array(Ion.u8, 1024).",
		},
	},
];
