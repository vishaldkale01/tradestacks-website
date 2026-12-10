# Contributing to TradeStack

TradeStack is an independent open-source initiative for Algorithmic Trading & Systems Engineering, under active development. Documentation, reproducible bug reports and focused website improvements are welcome.

## Choose the repository

- [Website issues](https://github.com/vishaldkale01/tradestacks-website/issues): copy, navigation, accessibility, presentation and build problems.
- [Engine issues](https://github.com/vishaldkale01/tradestack-algo-engine/issues): market analysis, signals, risk and paper/replay behavior. Follow the engine's own setup instructions and public release policy.
- [Gateway repository](https://github.com/vishaldkale01/upstox_api_integration): authenticated operator workspace and gateway behavior.

For a website issue, include the page URL, expected and actual behavior, reproduction steps, and relevant browser, viewport and theme. Use sanitized screenshots or synthetic examples. Never attach credentials, account identifiers, private recordings or raw trading logs.

## Make a website change

1. Find an existing issue or open one describing the problem. Discuss broad changes before implementing them.
2. Fork and clone the website repository, then create a branch for your change.
3. Follow the [README](README.md#run-locally-and-verify) to install dependencies and start Astro. No broker account, engine, Redis or MongoDB is needed.
4. Edit the source files, not generated `public/` or `dist/` copies. Keep changes focused on the issue.
5. Run `npm run build`. For visible changes, review affected pages at 1440, 768 and 375 px in both themes and with keyboard navigation. If touching the homepage, verify decision scenarios and the no-JavaScript walkthrough.
6. Open a pull request linking the issue. Describe the resulting behavior, checks performed and any unverified limitations. Include screenshots for visual changes.

Keep implemented, experimental and planned capabilities distinct. Preserve paper-trading notices, research evidence and limitations. Do not imply profitability or live-execution readiness. Changes to published datasets require provenance and approval review.

Local builds do not deploy. Production deployment is a separate authorized release; merging into the connected production branch may trigger it.
