# Changelog

## 0.1.0

First release.

- Full scan of a repo or folder. In a git repo, files ignored by git are skipped.
- `--diff` (against HEAD), `--base <ref>` (pull requests) and `--staged` (pre-commit) report only the
  lines a change adds.
- Rules at the default level: placeholder, stub, focused-test, fake-assert, skipped-test.
  Diff modes add removed-asserts and deleted-test. `--level low` adds empty-catch, silenced-check,
  not-implemented, mock-data, debugger and todo.
- `removed-asserts` does not count an always-true or weaker check (`toBeDefined()`, `is not None`) as a
  replacement. `deleted-test` stays quiet when the code under test is deleted in the same change.
- Ignores: `cutcorners-ignore` comments, `cutcorners-ignore-file`, `.cutcornersignore`, `--exclude`.
  Every suppressed finding and skipped file is listed in the output.
- `--strict` (diff modes): a change that adds an ignore comment or an ignore pattern fails with an
  `added-ignore` finding.
- `--json` output with `schemaVersion: 1`. Exit codes: 0 clean, 1 findings, 2 error.
- `docs/eval`: 15 planted-shortcut cases and a script to score them. `scripts/bench.js` and the bench
  workflow time full scans of tokio, django and vscode.
