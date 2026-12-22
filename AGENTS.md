# dsh-plugin-sdk

Shared parts for DeepSeek Harness (DSH) plugins in one package, each in its own folder with its source, tests and notes: `host/` (Host helpers, `./host` and `./host/build`), `channel/` (chat bridge helpers, `./channel` and `./channel/testing`), `ui/` (browser service `uiKit`), `actions/` (browser service `uiActions`, `./actions/item`) and `transfers/` (browser service `transfers`). `ui/`, `actions/` and `transfers/` build their own browser module (`scripts/build.mjs` in each, esbuild, testable alone); `scripts/build-client.js` joins them into the package's `client.js`, whose plugin starts them all. `index.js` is an empty Host row.

## Rules

- Checks: `npm run build` after any change under `ui/`, `actions/` or `transfers/` (a test fails when a built file is stale), `npm run check`, `npm test`. Node 22 or later.
- Service names (`uiKit`, `uiActions`, `transfers`), locale namespaces and style ids stay as they are: plugins and pages depend on them.
- Every public export is a subpath in `package.json` `exports`; a consumer never imports a file path inside the package.
- A change to a shared part is a release of the SDK; consumers move to it with their next release (they depend on a caret range).
- License: MIT (Lucide icons ISC).

