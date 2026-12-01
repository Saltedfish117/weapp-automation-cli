# Changelog

## 0.1.1 - 2026-12-01

Iteration based on the 2026-11-28 ~ 11-30 regression notes in
`plan/weapp-automation-cli-迭代建议-2026-11-30.md`.

- Fixed: `open`, `navigate`, `redirect` and `switch-tab` reported success before
  a same-path route with a different query had actually happened. The target is
  now reached only when the path and every requested query field match; a page
  that keeps its previous query returns `warning: "query-mismatch"` with
  `expectedQuery` and `actualQuery` instead of a silent success. A `navigateTo`
  that reports an error no longer treats the unchanged current page as landed.
- Added: `batch --spec @file` runs steps in one DevTools session and reports one
  envelope. Steps stop at the first failure unless `continueOnError` is set, and
  session/lifecycle commands are rejected before connecting. Step flags are
  validated against the same flag table as the command line, numbers are
  normalized to strings, and `--evidence-dir`/`--no-diagnostics` are inherited
  from the batch invocation.
- Added: `eval --page` binds `this` to the page instance; `eval` also reports
  `resultType` and decodes a JSON string into `jsonValue`.
- Added: `input --clear` empties the field and fails the assertion when the value
  does not read back empty (`input-clear-failed`) or cannot be read back
  (`input-clear-unverified`); `actual` is always echoed.
- Added: `up --wait-ready <route|selector>` returns only after the page is ready,
  reusing the `ready` conditions (a route target compares the path only), and
  `status` as an alias of `doctor`.
- Added: `help --topic <id>` and `help --full`; the default listing is compact,
  grouped by task, and opens with a hint that names `shot`. Evidence commands are
  no longer buried at the end of the table.
- Changed: `data` reports `found` for key presence (`null` is present) and adds
  `missing`; `page` lists `dataKeys` and `methodKeys` separately; `up` returns
  `projectPath` and, when the root is unresolved, `projectRootSource`;
  navigation error data keeps `expected` and adds `expectedPath`.
- Docs: README and the packaged skill describe the query check, the eval context,
  clearing inputs, and batch usage.

Validation: 173 unit/integration checks (`npm test`) and the packaging check. The
0.1.0 DevTools acceptance scenarios were not re-run for this release; navigation,
argument handling, result fields and the help payload changed, and no new runtime
dependency was added.

## 0.1.0 - 2026-10-21

Initial public release.

- Standalone `weapp` command for WeChat DevTools automation, page and element
  inspection, screenshots, visual baselines, assertions and reproducible scripts.
- Explicit installation wizard for Codex, DeepSeek Harness, VS Code Copilot and
  Claude Code, with shared skills, per-agent copies and CLI-only installation.
- Managed skill synchronization, conflict checks, backups, transaction recovery,
  uninstall, package updates and environment diagnostics.
- Global npm installation and an npx installer that hands off to a fixed global
  package version without retaining paths into the npx cache.
- Node.js 22 or newer; Windows acceptance completed. macOS remains unverified.

Validation: 158 unit/integration checks, nine isolated Windows distribution
scenarios, interactive cancellation, and read-only simulator connection, page,
screenshot and element-baseline checks. Copilot and Claude Code still require
chat-session reload and invocation verification; installed files alone do not
establish that a chat has loaded the skill.

The legacy SDK retains an upstream moderate dependency advisory. Compatible
security fixes and the remaining limitation are described in the README and
Windows acceptance report. Private screenshots and raw acceptance artifacts are
kept outside version control and the npm package.
