# Contributing

## Setup

```sh
git clone https://github.com/deAYS/cutcorners
cd cutcorners
npm install
npm test        # node:test, no extra runner
npm run lint    # biome
node bin/cutcorners.js --level low   # the repo scans itself in CI
```

Node 20 or newer. There are no runtime dependencies, and new ones need a strong reason.

## Reporting a false positive or a missed pattern

Open an issue with the line of code, the file name (the extension and test-or-not both matter),
and what you expected. One real example is worth more than a description.

## Adding or changing a rule

Rules live in `src/rules.js`. Each rule is a severity, a message and a `check` function over one line.

1. Write the test first in `test/scan.test.js`: at least one line that should match and one similar
   line that should not.
2. Run `npm test` and watch it fail.
3. Change the rule until it passes, then run the whole suite.
4. Run the tool on a couple of real repos you have locally with `--level low` and look at what it
   reports. If the rule fires on ordinary code, make it narrower or give it a lower severity.

Severity guide:

- `high`: almost never legitimate in finished code.
- `medium`: sometimes legitimate, worth a look in every change.
- `low`: common in healthy codebases, and only shown with `--level low`.

Keep `--json` output backwards compatible. Adding a field is fine. Removing or renaming one needs a
`schemaVersion` bump.

## Commits and pull requests

Small pull requests with a test for the change. Commit messages use the
`type: summary` form (`fix: ...`, `feat: ...`, `docs: ...`).
