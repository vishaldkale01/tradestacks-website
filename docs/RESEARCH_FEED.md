# Research feed on Workers Free

Production and branch previews request /api/research from separate KV namespaces. Use a synthetic bundle with snapshot.metadata.status set to "Synthetic test only" for those previews. Local development needs a same-origin API fixture for interactive results. A plain static server shows the unavailable state. The chart and summary download share one validated response. Without JavaScript, the report link opens the complete public JSON. The legacy JSON URLs remain available as archives with their original cutoff. Production rejects synthetic data. Never activate R2 or a paid Workers plan for this setup.

Use a dedicated KV namespace and bind it to the Pages project as RESEARCH. Test first with a preview-only namespace containing synthetic data. The function serves only the research-latest key. Treat the entire value as public when bound. No database credentials or KV API tokens belong in Pages. Verify that dist/_routes.json limits invocations to /api/research.

Run node scripts/check-research-feed.mjs with an optional path to a candidate JSON envelope. Check /api/research against the validated identifier-free bundle. Subsequent daily updates only replace the KV value. Check the cutoff after propagation. If the function is unavailable, configured pages show unavailable results. Reports over 96 hours old are marked stale. To roll back, pause the single publisher and restore a reviewed prior bundle to the same key. Free quotas are shared with other applications on the account.

## Browser checks

Build the site, then serve dist with `python3 -m http.server 8491 --bind 127.0.0.1 --directory dist`. With Playwright and Chromium installed, run `node scripts/check-report-ui.mjs`. Pass a validated report path as an optional argument to test another response. The test intercepts the local API route and exercises desktop and mobile widths. It never writes to KV.

## Preview availability

Keep a synthetic report at `research-latest` in the preview-only namespace without a time-to-live. A missing key or binding returns HTTP 503. Check the preview binding and the key separately. Validate the fixture with the feed checks and confirm the visible synthetic notice. Never connect preview to the production namespace or copy real records into preview.
