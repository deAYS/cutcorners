# Changelog

## 0.1.0

First release.

- Full scan of tracked and untracked files, respecting `.gitignore`. Plain folder walk outside git.
- `--diff`, `--base <ref>` and `--staged` modes that only report lines added by a change.
- Rules: placeholder, stub, focused-test, fake-assert, skipped-test, empty-catch, silenced-check,
  not-implemented, mock-data, debugger, todo. Diff-only: removed-asserts, deleted-test.
- `--json` output with `schemaVersion: 1`.
- `cutcorners-ignore` and `cutcorners-ignore-file` comments, `.cutcornersignore`, `--exclude`.
  The summary counts every ignored finding, skipped file and excluded file.
