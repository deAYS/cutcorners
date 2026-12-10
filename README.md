# cutcorners

A command-line check for unfinished code. It flags placeholder comments, stub functions, skipped or
focused tests, assertions that always pass, and test assertions removed in a change.

![cutcorners --diff on a change where the agent faked the payment call, skipped a test and replaced a real assertion with expect(true)](docs/demo.gif)

[![ci](https://github.com/deAYS/cutcorners/actions/workflows/ci.yml/badge.svg)](https://github.com/deAYS/cutcorners/actions/workflows/ci.yml)

Run it on changes from an AI coding agent, or from anyone, before you merge them. It reads source
files as text, works with most languages, needs no config and makes no network calls. It knows a
fixed list of patterns, so a clean run does not mean the code works. See [Limits](#limits) and the
[eval](docs/eval/README.md) for what it misses.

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

The exit code is 1 when anything is found, so it works as a CI step or a git hook as is.

## What it finds

| Rule | Level | Example |
| --- | --- | --- |
| `placeholder` | high | `// In a real app, this would call the API`, `# For now, just return a flat rate`, `// TODO: implement upload` |
| `stub` | high | `throw new Error('Not implemented')`, `todo!()`, `panic("TODO")`, `NotImplementedException`, Kotlin `TODO()`. Not in test files, where such stubs are normal test doubles. |
| `focused-test` | high | `it.only(...)`, `describe.only(...)`, `fit(...)` |
| `fake-assert` | high | `expect(true).toBe(true)`, `assert True`, `assertTrue(true)`, `assert!(true)` |
| `removed-asserts` | high | a change that removes more assertion lines from a test file than it adds. An always-true or weaker check (`toBeDefined()`, `is not None`) does not count as a replacement. |
| `deleted-test` | high | a change that deletes a test file, unless the code it tests is deleted too |
| `added-ignore` | high | with `--strict`: a change that adds a `cutcorners-ignore` comment or a `.cutcornersignore` pattern |
| `skipped-test` | medium | `it.skip`, `test.todo`, `xit`, `@pytest.mark.skip`, `t.Skip()`, `#[ignore]`, `@Disabled`. Conditional skips (`skipIf`, `skip ... if`) are left alone. |
| `empty-catch` | low | `catch (e) {}`, `except: pass`, `if err != nil {}` |
| `silenced-check` | low | `// @ts-ignore`, bare `// eslint-disable-next-line`, bare `# type: ignore` or `# noqa` |
| `not-implemented` | low | `raise NotImplementedError`, Rust `unimplemented!()`. Often used on purpose for abstract or unsupported methods. |
| `mock-data` | low | `const mockUsers = [...]` or "Lorem ipsum" outside tests and mock folders |
| `debugger` | low | `debugger;`, `breakpoint()`, `binding.pry` |
| `todo` | low | `TODO`, `FIXME`, `XXX`, `HACK` comments |

The default level is `medium`. Low rules are noisy on older codebases, so they only run with
`--level low`, and the summary says how many low findings were hidden. `removed-asserts`,
`deleted-test` and `added-ignore` need a diff mode (`--diff`, `--base` or `--staged`).
`cutcorners --rules` prints the full list.

Languages: JS/TS (and Vue, Svelte, Astro), Python, Go, Rust, Java, Kotlin, C#, C/C++, Swift, Dart,
Scala, PHP, Ruby, shell, Lua, SQL and a few more. Placeholder phrases are only matched inside comments
and docstrings. Test rules ignore code quoted inside strings.

## How well it works

**Planted shortcuts.** [docs/eval](docs/eval/README.md) has 15 small changes written by a separate
agent session that could not see the rules: 10 with 12 planted shortcuts, 5 legitimate changes
that look similar. On the first run, at the default level, cutcorners caught 5 of the 12 and flagged
2 of the 5 legitimate changes. After three general rule fixes it catches 6 of 12 with no false
positives, but that second number was measured on the same cases. Most misses leave no text
behind: a hard-coded return value, an edited expected value, an error that is logged and dropped.
`npm run eval` reruns it.

**Speed and noise on large repos.** Full scans (no `--diff`) of three open-source repos at fixed
commits, median of 5 runs, Node startup included:

| Repo | Commit | Files scanned | High | Medium | Windows laptop | GitHub runner |
| --- | --- | --- | --- | --- | --- | --- |
| tokio-rs/tokio | `b1ad429` | 816 | 4 | 4 | 0.39 s | 0.61 s |
| django/django | `de37857` | 2,990 | 8 | 6 | 1.11 s | 1.73 s |
| microsoft/vscode | `5ab1618` | 16,962 (16,963 on Linux) | 119 | 202 | 9.1 s | 15.2 s |

Windows laptop: Windows 11, Intel i7-14700F, 64 GB RAM, SSD, Node 24.21. GitHub runner: the
`ubuntu-latest` runner in [the bench workflow](.github/workflows/bench.yml), 4 vCPUs, [run 48578132001](https://github.com/deAYS/cutcorners/actions/runs/48578132001).

To reproduce one row:

```sh
git init django && cd django
git fetch --depth 1 https://github.com/django/django de37857e23ad9852f0df343ffb38a69683fd0691
git checkout -q FETCH_HEAD
node /path/to/cutcorners/scripts/bench.js . 5
```

The high findings in these repos are mostly real deferred work (`// TODO: not implemented yet`,
`// Hardcoded for now`) and methods that throw "not implemented" on purpose. A full scan of an old
codebase reports those. `--diff` and `--base` report only what a change adds, which is the main use.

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
`--diff` only sees uncommitted work. When nothing has changed since HEAD it says so and points at `--base`.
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
      - run: npx --yes github:deAYS/cutcorners#v0.1.0 --base origin/${{ github.base_ref }} --strict
```

`--base` checks only the lines the pull request adds, so old code in the repo does not fail the build.
`--strict` also fails the build when the pull request adds an ignore comment or an ignore pattern.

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

--strict                    with --diff, --base or --staged: fail on ignores the change adds
--level <high|medium|low>   lowest severity to report (default: medium)
--exclude <glob>            skip matching paths; repeatable. Also read from .cutcornersignore
--json                      JSON output for scripts and agents
--rules                     list the rules
--no-color                  plain output (NO_COLOR is respected too)
```

Exit codes: `0` nothing found, `1` findings, `2` usage or git error. With `--strict`, an added ignore
is a finding (`added-ignore`), so it exits 1 like any other finding.

## Ignoring findings

- `// cutcorners-ignore: reason` on the line, or on the line above it. Any comment style works.
- `cutcorners-ignore-file` in the first five lines of a file skips the whole file.
- `.cutcornersignore` in the repo root: one glob per line. `*`, `**` and `?` work as in `.gitignore`;
  a pattern without a slash matches at any depth. There is no `!` negation.
- `--exclude 'generated/**'` on the command line.

Every ignore shows up in the output. Findings suppressed by `cutcorners-ignore` are listed under
"Ignored with cutcorners-ignore", files skipped by `cutcorners-ignore-file` are listed under
"Skipped with cutcorners-ignore-file", and the summary counts files excluded by `.cutcornersignore`
or `--exclude`. In CI, add `--strict` so a change cannot add new ignores without failing.

In a git repo, files ignored by git are skipped. Outside one, every file is read and the summary says
`.gitignore` was not applied. `node_modules`, `dist`, `build`, `vendor`, `target`, `.venv`, minified
files, binaries and files over 1 MB are always skipped.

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
  ],
  "ignores": [],
  "skippedPaths": []
}
```

Paths are relative to the current directory and use `/`. Lines start at 1. `line` is `null` for
`deleted-test`. `ignores` has the same shape as `findings`. On errors the output is
`{"schemaVersion": 1, "error": "..."}` with exit code 2. `schemaVersion` changes only when a field
is removed or changes meaning.

## Limits

cutcorners reads source as text, line by line, with regular expressions. It does not parse or run your
code, so it cannot tell that a function returns hard-coded data unless a comment or a name gives it away.
In the eval it missed half of the planted shortcuts, mostly ones like that. A clean run means none of
the known patterns showed up. It does not mean the work is done, and the tool says so on every clean run.

An agent that has read the rule list can word its way around it. Diff mode, the ignore list and
`--strict` make that harder to hide, not impossible. Treat findings as review prompts, not as a score.

## Why not...

- **ESLint rules** (`no-only-tests`, `jest/no-disabled-tests`, `jest/no-focused-tests`, `no-empty`,
  `@typescript-eslint/ban-ts-comment`): use them if you have a JS/TS project and keep its config up to
  date. They don't cover Python, Go or Rust, they don't read comments for placeholder phrases, and they
  can't see an assertion that was deleted.
- **Semgrep**: can express every rule here, but you write and maintain the rules yourself. cutcorners is
  a fixed rule set with no setup.
- **leasot and other TODO finders**: they list TODO and FIXME comments. That is one low-level rule here.
- **Skylos**: a much larger suite (dead code, security checks, package checks, skipped and deleted tests,
  a cloud dashboard), installed with pip. If you want all of that in one tool, use it. cutcorners does
  one job and has no setup.
- **Asking another LLM to review the diff**: it can catch the silent shortcuts that cutcorners misses,
  but it is slower, costs money, and can give a different answer on each run. cutcorners gives the same
  answer every time. The two work fine together.

## Contributing

False positives and missed patterns are the most useful reports. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
