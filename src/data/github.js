// @ts-check
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const SNAPSHOT_PATH = "src/data/github-repos.json";
const ORG_REPOS_URL =
	"https://api.github.com/orgs/OpenLuau/repos?per_page=100&type=public";
const EXCLUDED = new Set(["openluau/website"]);

/**
 * @typedef {object} OrgRepo
 * @property {string} fullName
 * @property {string} name
 * @property {string} url
 * @property {string} homepage
 * @property {string} description
 * @property {string | null} language
 * @property {number} stars
 * @property {number} forks
 * @property {string} license
 * @property {string} pushedAt
 */

/** @returns {Promise<OrgRepo[]>} */
async function readSnapshot() {
	const raw = await readFile(resolve(SNAPSHOT_PATH), "utf8");
	return JSON.parse(raw);
}

/** @returns {Promise<OrgRepo[]>} */
async function fetchLiveRepos() {
	/** @type {Record<string, string>} */
	const headers = {
		Accept: "application/vnd.github+json",
		"User-Agent": "openluau.org-build",
	};
	if (process.env.GITHUB_TOKEN) {
		headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	}
	const res = await fetch(ORG_REPOS_URL, { headers });
	if (!res.ok) {
		throw new Error(`GitHub API ${res.status} for ${ORG_REPOS_URL}`);
	}
	const items = await res.json();
	if (!Array.isArray(items)) {
		throw new Error("Unexpected GitHub API payload");
	}
	return items
		.filter((r) => r && !r.private && !r.archived && !EXCLUDED.has(String(r.full_name).toLowerCase()))
		.map((r) => ({
			fullName: String(r.full_name),
			name: String(r.name),
			url: String(r.html_url),
			homepage: String(r.homepage || ""),
			description: String(r.description || ""),
			language: r.language ? String(r.language) : null,
			stars: Number(r.stargazers_count || 0),
			forks: Number(r.forks_count || 0),
			license: r.license?.spdx_id ? String(r.license.spdx_id) : "MIT",
			pushedAt: String(r.pushed_at || ""),
		}))
		.sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
}

/**
 * Load public OpenLuau GitHub repository metadata.
 * Production builds fetch live metadata (falling back to the committed snapshot
 * if offline unless `FAIL_ON_FETCH=1`); dev builds read the snapshot directly.
 * @returns {Promise<Map<string, OrgRepo>>}
 */
export async function loadOrgRepos() {
	const offline =
		process.env.OFFLINE_SNAPSHOTS === "1" || import.meta.env.DEV;
	/** @type {OrgRepo[]} */
	let repos;
	if (offline) {
		repos = await readSnapshot();
	} else {
		try {
			repos = await fetchLiveRepos();
			if (process.env.WRITE_SNAPSHOTS === "1") {
				await writeFile(
					resolve(SNAPSHOT_PATH),
					`${JSON.stringify(repos, null, 2)}\n`,
					"utf8",
				);
			}
		} catch (err) {
			if (process.env.FAIL_ON_FETCH === "1") throw err;
			repos = await readSnapshot();
		}
	}
	return new Map(repos.map((r) => [r.fullName.toLowerCase(), r]));
}
