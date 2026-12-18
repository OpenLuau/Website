# openluau.org

Website and LuauDocs build for **OpenLuau**, hosting open-source libraries and developer tooling for Luau.

Built with Astro and Bun, composing library documentation (starting with `OpenLuau/Ion` at `/ion/`) into a single static site deployed on Cloudflare Pages.

## Development

Use Node.js 24 (see `.node-version`) and Bun:

```sh
bun install
bun run dev
```

`bun run build` builds the root Astro site to `dist/`, builds each LuauDocs project declared in `src/data/libraries.js` into `dist/<slug>/` (preferring sibling checkouts like `../ion` locally, and cloning from GitHub on CI/Cloudflare Pages), and overlays static interactive tools under `/ion/tools/`.

`bun run build:site` rebuilds only the root Astro pages without running LuauDocs. `bun run card` regenerates `public/og.png` from `src/assets/card.html`.

## Cloudflare Pages setup

In **Workers & Pages -> Create application -> Pages -> Import an existing Git repository**, connect `OpenLuau/Website` with:

| Setting | Value |
| --- | --- |
| Project name | `openluau` |
| Production branch | `main` |
| Framework preset | Astro |
| Root directory | Leave blank (repository root) |
| Build command | `bun install && bun run build` |
| Build output directory | `dist` |
| Build system | v3 |
| Environment variable (production & preview) | `SKIP_DEPENDENCY_INSTALL=1` |

Pushes to `main` deploy to production and branches receive preview deployments via Cloudflare Git integration with zero Cloudflare secrets in this repository.

## Auto-rebuilding when Ion updates

Create a Cloudflare Pages Deploy Hook targeting `main` and store its URL as the `PAGES_DEPLOY_HOOK_URL` Actions secret in `OpenLuau/Ion`. Pushes to `OpenLuau/Ion` touching source, guides, or benchmark assets will trigger a fresh `openluau.org` build automatically.

## Adding a new OpenLuau library

1. Add `luaudocs.toml` and `.luaudocs/` to the library repository with `[docs] url = "https://openluau.org/<slug>"`.
2. Add a manifest entry in `src/data/libraries.js` and add `/<slug>/assets/*` immutable caching to `public/_headers` plus `Sitemap: https://openluau.org/<slug>/sitemap.xml` to `public/robots.txt`.
3. Add a deploy-hook trigger workflow to the library repository using the same `PAGES_DEPLOY_HOOK_URL` secret.
