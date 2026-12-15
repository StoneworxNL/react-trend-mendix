# React Trend widget

Mendix pluggable widget (web) that draws a sparkline/trend line. The drawing is a small in-repo rewrite of
[react-trend](https://github.com/unsplash/react-trend) by Unsplash (MIT). Public repo, MIT, published on the Mendix
Marketplace by Stoneworx. Requires Mendix 11.

## Before you start

Check open PRs and branches first (`gh api repos/StoneworxNL/react-trend-mendix/pulls`) and build on them; work is
often already in progress there. Fixes for an open PR go on its branch.

## Build and test

-   Node 22 (22.18 or later, see `engines`). Install with `npm ci`.
-   `npm run lint`, `npm test` (Jest, with Babel instead of SWC, see `jest.config.js`), `npm run release`.
-   `npm run release` builds the production .mpk in `dist/<version>/`, then `postrelease` runs
    `scripts/check-mpk.mjs`, which fails when the .mpk has no `LICENSE` or `dependencies.txt`, or when its LICENSE
    lacks the react-trend notice. Always ship the `release` build, not `npm run build`.
-   `rollup.config.mjs` copies LICENSE into the .mpk itself: the widget tools skip it on Windows (their glob fails on
    backslash paths). Keep it.
-   `npm run build` is a development build and also copies the widget into the Mendix app at `config.projectPath`
    (`../../`).
-   Source: `src/MendixReactTrend.jsx` (Mendix props), `src/components/ReactTrendComponent.jsx`,
    `src/components/Trend.jsx` and `trend.helpers.js` (the drawing), `src/MendixReactTrend.editorConfig.js` (Studio
    Pro properties, checks and preview).
-   The demo module is `demo/TrendDemo.mpk`; the demo app itself lives in Mendix Team Server. Re-export it after every
    release so it bundles the current widget.

## Releasing a new version

Bump the version in both `package.json` and `src/package.xml`, update `CHANGELOG.md`, and describe the change in the
PR and release notes.

## Compliance

-   No secrets, credentials, internal URLs or customer data in the repo (the `Compliance` workflow runs gitleaks on
    the full history).
-   Bundled (production) dependencies must be MIT, MIT-0, ISC, BSD-2/3-Clause, 0BSD, Apache-2.0, Python-2.0, CC0-1.0
    or BlueOak-1.0.0 (the `Compliance` workflow checks this).
-   `src/components/Trend.jsx` and `trend.helpers.js` are derived from react-trend. Keep the "Third-party notices"
    section in `LICENSE`; it ships in the .mpk and `scripts/check-mpk.mjs` checks for it.
-   No reviewer or colleague names or logins in repo files. `request-review.yml` reads the reviewer from the
    `PR_REVIEWER` repository or organization variable.
