# Research feed on Workers Free

Only branch previews under *.tradestacks-website.pages.dev request /api/research. Use a synthetic bundle with snapshot.metadata.status set to "Synthetic test only" for those previews. The archive stays active by default. Never activate R2 or a paid Workers plan for this setup.

Use a dedicated KV namespace and bind it to the Pages project as RESEARCH. Test first with a preview-only namespace containing synthetic data. The function serves only the research-latest key. Treat the entire value as public when bound. No database credentials or KV API tokens belong in Pages. Verify that dist/_routes.json limits invocations to /api/research.

Run node scripts/check-research-feed.mjs with an optional path to a candidate JSON envelope. Test /api/research, once a separate production binding is approved, set the production fallback of RESEARCH_URL to '/api/research' and deploy the site once. Subsequent daily updates only replace the KV value. Check the cutoff after propagation. If the function is unavailable, configured pages show unavailable results. Reports over 96 hours old are marked stale. To roll back, pause the single publisher and restore a reviewed prior bundle to the same key. Free quotas are shared with other applications on the account.
