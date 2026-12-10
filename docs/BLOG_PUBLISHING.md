# TradeStack Journal — publishing and deployment

The journal is built with **Astro + Markdown content collections**. It is an incremental migration: the previously shipped nine HTML pages are copied **without modification** into Astro's build output, alongside newly generated blog pages.

## How to add a post

Create a new file under `src/content/blog/<permanent-kebab-case-slug>.md`.

Example:

```markdown
---
title: "A Clear, Evidence-Based Technical Article"
description: "A concise description of the subject and what evidence was examined."
published: 2026-11-19
category: Engineering
tags: [Python, Research]
draft: false
---

## The question

Explain the motivation and evidence. Distinguish code review from runtime proof.
```

Supported categories: **Engineering**, **Research**, **Architecture**, **Project Updates**.

The filename becomes `/blog/<permanent-kebab-case-slug>/`. Do not rename published slugs without setting redirects to avoid breaking bookmarks or search links. The RSS feed and sitemap are generated automatically at build time.

**Editorial requirements:** never publish Upstox tokens, account/user identifiers, raw private logs or market depth, internal source code that is not already approved for public release, invented returns, or performance results without date, sample, execution mode, fees and limitations.

## Local development

Use Node.js **22.12+** and npm **9.6.5+**. See the [README](../README.md#run-locally-and-verify) for the canonical setup and verification instructions. There is no committed lockfile; use `npm install`, not `npm ci`.

```bash
npm install
npm run dev
# open http://127.0.0.1:4321/blog/
npm run build
npm run preview
```

The build command stages allowlisted original HTML/CSS/JS assets into `public/`, runs Astro's static output and verifies that the old pages are identical to the originals while blog URLs, RSS, sitemap and links are present.

Output: `dist/`.

**The existing site is still plain HTML in the repo root.** The Astro conversion is intentionally incremental; it does not rewrite the original pages yet. Blog pages share the original brand stylesheet, navigation, logo and footer design through an Astro layout.

## Authorized deployment and verification

The required Cloudflare Pages configuration is documented in the [README](../README.md#deployment-configuration): build with `npm run build` and publish `dist/` using Node.js 22.12+ and npm 9.6.5+. The current Cloudflare configuration must be checked in the project settings; this guide does not establish its live state.

1. Complete review and local build/browser checks before an authorized release. Merging into the connected `main` branch may trigger production deployment.
2. Confirm the deployed source includes the Astro build files and that Cloudflare uses the required build command, output directory and runtime. Serving the repository root bypasses generated content.
3. After the authorized deployment, verify the homepage, existing HTML routes, `/roadmap/`, `/blog/`, every published article, `/rss.xml`, `/sitemap.xml`, brand assets and navigation.
4. Check key external links, canonical URLs and social metadata, plus desktop/tablet/mobile layouts in both themes. Record the deployed commit and results.
5. If the release fails, use the project's approved rollback procedure to restore a known-good deployment and inspect the build logs. Never add backend credentials to the website build.

Local `npm run build` and `npm run preview` do not deploy. Production verification remains a release step, not an outcome of a local build.

## Live research monitor remains separate

Astro renders static blog posts at build time. A future read-only monitor can use separately authenticated/sanitized endpoints (e.g. Cloudflare Workers), without adding browser access to the private engine, Redis, MongoDB or broker tokens. Multi-user paper simulation remains a future roadmap item.
