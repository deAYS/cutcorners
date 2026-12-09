# cutcorners

Find the corners your coding agent cut.

cutcorners lists the spots where code only looks finished: placeholder comments, stub functions,
skipped and focused tests, assertions that are always true, and assertions deleted in a diff.
It works on any language, needs no config, and makes no network calls.

[![ci](https://github.com/deAYS/cutcorners/actions/workflows/ci.yml/badge.svg)](https://github.com/deAYS/cutcorners/actions/workflows/ci.yml)

![cutcorners --diff on a change where the agent faked the payment call, skipped a test and replaced a real assertion with expect(true)](docs/demo.gif)

## Install

```sh
npx github:deAYS/cutcorners
```

Needs Node 20 or newer and git. It is not on the npm registry yet, so the name has the `github:` prefix.
To keep it installed: `npm install -g github:deAYS/cutcorners`, then run `cutcorners`.

## Quickstart

```sh
cd your-project
npx github:deAYS/cutcorners           # every source file in the repo
npx github:deAYS/cutcorners --diff    # only lines added since the last commit
```

Output:

```
src/checkout.spec.ts
      7  high    removed-asserts  1 assertion line removed, 0 added
      9  medium  skipped-test     it.skip('rejects an empty cart', async () => {
     14  high    fake-assert      expect(true).toBe(true);

src/checkout.ts
      6  high    placeholder      // In a real app, this would call the payment provider
     12  high    stub             throw new Error('Not implemented');

5 findings in 2 files (4 high, 1 medium). Checked 2 changed files against HEAD.
```

Exit code is 1 when anything is found, so it works as a CI step or a git hook without wrappers.

## What it finds

| Rule | Level | Example |
| --- | --- | --- |
| `placeholder` | high | `// In a real app, this would call the API`, `# For now, just return a flat rate`, `// TODO: implement upload` |
| `stub` | high | `throw new Error('Not implemented')`, `todo!()`, `panic("TODO")`, `NotImplementedException`, Kotlin `TODO()` |
| `focused-test` | high | `it.only(...)`, `describe.only(...)`, `fit(...)` |
| `fake-assert` | high | `expect(true).toBe(true)`, `assert True`, `assertTrue(true)`, `assert!(true)` |
| `removed-asserts` | high | a diff that deletes more assertion lines from a test file than it adds |
| `deleted-test` | high | a diff that deletes a test file |
| `skipped-test` | medium | `it.skip`, `test.todo`, `xit`, `@pytest.mark.skip`, `t.Skip()`, `#[ignore]`, `@Disabled` |
| `empty-catch` | low | `catch (e) {}`, `except: pass`, `if err != nil {}` |
| `silenced-check` | low | `// @ts-ignore`, bare `// eslint-disable-next-line`, bare `# type: ignore` or `# noqa` |
| `not-implemented` | low | `raise NotImplementedError` (also used for abstract methods, so low) |
| `mock-data` | low | `const mockUsers = [...]` or "Lorem ipsum" outside tests and mock folders |
| `debugger` | low | `debugger;`, `breakpoint()`, `binding.pry` |
| `todo` | low | `TODO`, `FIXME`, `XXX`, `HACK` comments |

The default level is `medium`. Low rules are noisy on older codebases, so they run only with `--level low`.
The summary still tells you how many low findings it hid. `removed-asserts` and `deleted-test` need a diff
mode (`--diff`, `--base` or `--staged`). Run `cutcorners --rules` for the full list.

Languages: JS/TS (and Vue, Svelte, Astro), Python, Go, Rust, Java, Kotlin, C#, C/C++, Swift, Dart, Scala,
PHP, Ruby, shell, Lua, SQL and a few more. Placeholder phrases are only matched inside comments and
docstrings, never inside strings.

## Where to run it

### Tell your agent

Put this in `AGENTS.md` (or whatever instruction file your agent reads):

```md
## Before you say a task is done
Run `npx --yes github:deAYS/cutcorners --diff` before you commit, or
`npx --yes github:deAYS/cutcorners --base main` if your work is already committed on a branch.
Fix every finding. If a finding is intended, add a `cutcorners-ignore: <reason>` comment on that line
and mention it in your reply.
```

`--yes` stops npx from waiting for a confirmation that a non-interactive agent can't give.
`--diff` only sees uncommitted work; when nothing has changed since HEAD it says so and points at `--base`.
Agents that parse output can use `--json` (see below).

### Pull requests

```yaml
# .github/workflows/cutcorners.yml
name: cutcorners
on: pull_request
jobs:
  cutcorners:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # --base needs the history of the target branch
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npx --yes github:deAYS/cutcorners#v0.1.0 --base origin/${{ github.base_ref }}
```

`--base` checks only the lines the PR adds, so old code in the repo does not fail the build.

### Pre-commit hook

Install it once with `npm install -g github:deAYS/cutcorners`, then add `cutcorners --staged` to your
pre-commit hook (husky, lefthook, pre-commit, or `.git/hooks/pre-commit`). For a repo with no hook yet:

```sh
printf '#!/bin/sh\nexec cutcorners --staged\n' > .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

That overwrites an existing `.git/hooks/pre-commit`, so check first. `--staged` reads the staged
version of each file, not the working copy.

## Options

```
cutcorners [paths...]       scan files (in a git repo, files ignored by git are skipped)
cutcorners --diff           only lines added since HEAD, plus untracked files
cutcorners --base <ref>     only lines added since the merge-base with <ref> (pull requests)
cutcorners --staged         only staged changes (pre-commit hook)

--level <high|medium|low>   lowest severity to report (default: medium)
--exclude <glob>            skip matching paths; repeatable. Also read from .cutcornersignore
--json                      JSON output for scripts and agents
--rules                     list the rules
--no-color                  plain output (NO_COLOR is respected too)
```

Exit codes: `0` nothing found, `1` findings, `2` usage or git error.

## Ignoring findings

- `// cutcorners-ignore: reason` on the line, or on the line above it. Any comment style works.
- `cutcorners-ignore-file` in the first five lines of a file skips the whole file.
- `.cutcornersignore` in the repo root: one glob per line. `*`, `**` and `?` work as in `.gitignore`;
  a pattern without a slash matches at any depth. There is no `!` negation.
- `--exclude 'generated/**'` on the command line.

In a git repo, files ignored by git are skipped. Outside one, every file is read and the summary says
`.gitignore` was not applied. `node_modules`, `dist`, `build`, `vendor`, `target`, `.venv`, minified
files, binaries and files over 1 MB are always skipped.

Nothing is hidden quietly. The summary counts findings suppressed by `cutcorners-ignore` comments,
files skipped by `cutcorners-ignore-file`, and files excluded by `.cutcornersignore` or `--exclude`,
so a change that hides ten findings behind ignore comments shows up as "10 ignored".

## JSON output

```sh
cutcorners --diff --json
```

```json
{
  "schemaVersion": 1,
  "tool": { "name": "cutcorners", "version": "0.1.0" },
  "mode": "diff",
  "base": { "ref": "HEAD", "sha": "3f2c1e0..." },
  "level": "medium",
  "filesScanned": 3,
  "skippedFiles": 0,
  "excludedFiles": 0,
  "counts": { "high": 5, "medium": 1, "low": 0 },
  "ignored": 0,
  "hidden": 0,
  "findings": [
    {
      "file": "src/checkout.ts",
      "line": 6,
      "rule": "placeholder",
      "severity": "high",
      "message": "placeholder comment",
      "text": "// In a real app, this would call the payment provider"
    }
  ]
}
```

Paths are relative to the current directory and use `/`. Lines start at 1. `line` is `null` for
`deleted-test`. On errors the output is `{"schemaVersion": 1, "error": "..."}` with exit code 2.
`schemaVersion` changes only when a field is removed or changes meaning.

## Limits

cutcorners reads source as text, line by line, with regular expressions. It does not parse or run your
code, so it cannot tell that a function returns hard-coded data unless a comment or a name gives it away.
A clean run means none of the known patterns showed up. It does not mean the work is done, and the tool
says so on every clean run.

An agent that has read the rule list can word its way around it. Diff mode and the ignore count make
that harder to hide, not impossible. Treat findings as review prompts, not as a quality score.

## Why not...

- **ESLint rules** (`no-only-tests`, `jest/no-disabled-tests`, `jest/no-focused-tests`, `no-empty`,
  `@typescript-eslint/ban-ts-comment`): use them if you have a JS/TS project and keep its config in shape.
  They don't cover Python, Go or Rust, they don't read comments for placeholder phrases, and they can't
  see an assertion that was deleted.
- **Semgrep**: can express every rule here, but you write and maintain the rules yourself. cutcorners is a
  fixed rule set that works with no setup.
- **leasot and other TODO finders**: they list TODO and FIXME comments. That is one low-level rule here.
- **Skylos**: a much larger suite (dead code, security checks, package checks, skipped and deleted tests,
  a cloud dashboard), installed with pip. If you want all of that in one tool, use it. cutcorners does
  one job and has no setup.
- **Asking another LLM to review the diff**: slower, costs money, and gives a different answer on each run.
  cutcorners gives the same answer every time and scans a 270-file repo in about half a second.

## Contributing

False positives and missed patterns are the most useful reports. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
