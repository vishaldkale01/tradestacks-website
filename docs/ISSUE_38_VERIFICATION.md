# Issue #38 — local build and browser verification

Date: 10 December 2026 (Asia/Kolkata). Base commit: `3f31093`. Candidate: draft PR #39, including positioning, contribution, build-documentation and LinkedIn changes, plus the toolchain, accessibility and audit updates described below. Earlier pushes triggered automatic Cloudflare branch previews; no production release or merge was initiated. The review follow-up uses the Cloudflare-specific `[CF-Pages-Skip]` commit prefix to prevent another preview while GitHub Actions runs.

## Build

**PASS:** `npm run build` completes and its existing static verifier passes. It checks nine preserved main HTML routes, four generated journal articles, assets, internal file links, RSS, sitemap, research aggregate reconciliation, theme controls and roadmap coverage. `npm run preview -- --port 4173` serves the built site locally.

Two local problems were reproduced and resolved:

1. The interrupted dependency installation contained an invalid esbuild executable. A fresh install using npm 10.9.2 and an isolated cache restored a working esbuild 0.27.7 and Astro 6.4.8. The incomplete dependency directory was moved out of the repository into the temporary tool directory.
2. The Windows Astro `.cmd` launcher broke on the checkout's `&` character. Direct Node invocation worked. The `dev`, `build` and `preview` scripts now invoke `node ./node_modules/astro/bin/astro.mjs`; the original failing `npm run build` command then passed in the same checkout.

`package.json` now records npm >=9.6.5, matching the documented requirement. Node v26.13.1 was used locally. The machine's default npm launcher still reports 8.7.0; dependency installation was done with the isolated supported npm version. A repository lockfile was not added. Generated roadmap staging files and browser evidence are ignored by Git.

## Accessibility remediation

The initial audit found five accessibility rule categories on the original commit. These have now been addressed:

| Finding | Fix |
| --- | --- |
| Visible labels missing from accessible names | Brand links use their visible text; article links retain “Read article” in their names; stage buttons use zero-padded numbers in both HTML and JavaScript updates. |
| Methodology link distinguishable only by color | Added a persistent underline. |
| Dashboard connection/footer contrast | Darkened the light-theme status color, added a dark-theme status color, and used the theme's readable muted text for the footer. |
| Invalid dashboard definition list | Activity rows now contain `dt`/`dd` pairs within their grouping `div`. Displayed data is unchanged. |
| Scrollable code and tables not keyboard-focusable | Added static focus targets and visible outlines. A small build-time rehype plugin makes Markdown tables focusable even with JavaScript disabled. |
| Dark-theme skip-link contrast | Uses theme-aware foreground/background colors; its focused position remains above the header. |

The custom contrast scanner now excludes one-pixel labels fully clipped with `inset(50%)`. These are not painted text. Axe still scans the pages normally; no axe rules or findings were suppressed.

The build succeeds with Astro 6.4.8. It emits a nonblocking deprecation notice for the `markdown.rehypePlugins` configuration API, which remains supported by the repository's declared Astro 6 range.

## Browser checks

**PASS:** `node scripts/audit-themes.mjs` exits 0. Chromium 159.0.8154.6 through Playwright, served locally from the built output.

- **96 route renders passed:** 16 routes × 1440/768/375 px × light/dark, with zero axe violations, computed contrast failures, page JavaScript errors or horizontal document overflow.
- **26 functional checks passed:** theme behavior, menu keyboard/focus handling, decision outcomes and stage names, no-JavaScript fallbacks, skip-link activation/contrast, keyboard scrolling of code and tables with JavaScript both enabled and disabled, and dashboard definition-list semantics.
- The corrected connection/footer colors additionally passed targeted axe contrast checks in all four workspace themes: light, blue, dark and black.
- Focused dark-theme mobile skip-link and code-block screenshots were visually inspected; text and focus outlines are clear.
- SHA-256 checks confirm both published dataset files are byte-for-byte unchanged. `git diff --check` passes.

The no-JavaScript scrolling regression test polls scroll position from Node rather than relying on page-side animation polling. Direct checks and the final test run confirmed native ArrowRight scrolling for code blocks, the case-study table and generated Markdown tables in both themes.

## Reproduce and inspect evidence

Use the supported Node/npm versions from the README:

```bash
npm install
npm run build
npm install --no-save --package-lock=false playwright @axe-core/playwright
npx playwright install chromium
npm run preview -- --port 4173
# In another terminal:
node scripts/audit-themes.mjs
```

The audit includes `/roadmap/`, all three requested widths, decision scenarios, skip-link keyboard activation/contrast, keyboard scrolling with and without JavaScript, dashboard definition-list semantics and no-JavaScript fallbacks. Independent page audits run in batches of four; interaction checks remain sequential.

Local generated evidence is in `evidence/theme-audit/` (ignored by Git):

- `report.json`: complete final route and functional-check results.
- `baseline-verified.json`: six successful baseline comparisons. The earlier `baseline-report.json` had resource-loading failures and is not used for conclusions.
- Per-route/theme/width screenshots from the final audit. `focused-skip-dark-375.png` and `focused-code-dark-375.png` capture the accessibility focus states. Earlier `review-*.png` sheets document the positioning review before this remediation.
- `workspace-contrast.json`: checks of the changed status/footer colors in light, blue, dark and black workspace themes.
- `dataset-integrity.json`: SHA-256 evidence that the datasets are byte-for-byte unchanged.

This browser suite covers Chromium, not cross-browser certification or screen-reader testing. A separate CI performance smoke result is recorded below. Dataset publication approval and authorized production verification remain separate gates. Both dataset files remain byte-for-byte unchanged from the base commit.

## Final review follow-up

The independent standards and issue-scope source reviews found no blocking code defects. A separate metadata check found missing Open Graph tags on `/roadmap/`; the follow-up adds title, description, image, type and canonical sharing URL without changing roadmap milestones.

- **#28 — metadata and links:** local output checks cover canonical URLs, descriptions and Open Graph title/description/image on all 15 indexable routes. The build also verifies internal file links, sitemap and RSS. HTTP HEAD checks returned 200 for `https://tradestacks.dev` and the public website, engine and gateway GitHub repositories on 10 December 2026. The supplied LinkedIn destination remains `https://www.linkedin.com/company/tradestacks`. Production social-card rendering and indexing remain release checks, not claims established by local metadata inspection.
- **#29 — quality:** build and the 96-render/26-functional-check Chromium suite are rerun for this follow-up. The preceding [CI browser run](https://github.com/vishaldkale01/tradestacks-website/actions/runs/48599933877) contains a reviewed Lighthouse 13.8.0 mobile homepage report: performance 92, accessibility 100, best practices 100, SEO 100; LCP 1.8 s, CLS 0.035, total blocking time 320 ms. This is one local-server lab sample, not field performance or an enforced budget. The Lighthouse step is advisory (`continue-on-error`); workflow success alone does not establish a performance pass. Performance budgets and screen-reader coverage remain tracked by #29.
- **#30 — roadmap:** reviewed the current issue and retained the existing delivered, validation, planned and exploratory distinctions and all linked issue milestones. Build verification checks roadmap navigation, disclosure structure and links to #13–#30. Runtime capability/status reconciliation and deployed-state verification remain #30 follow-ups; this PR does not claim to close them.
- **#13 — instrument:** existing scenario switching, keyboard controls, reset and no-JavaScript fallback remain covered by the browser suite.

### Remaining announcement gates

Dataset provenance/publication approval is still unresolved. In particular, `dashboard-history.json` contains individual trade rows; unchanged bytes do not establish compliance with #38's no-raw-trading-records release gate. Do not treat the dataset as approved or announce readiness on the strength of these code checks. No dataset or engine behavior was changed.

Production configuration, deployed commit, production links and social sharing must be verified only after a separately authorized release. PR #39 remains a draft and references, rather than closes, #38.
