# Eval: planted shortcuts

How many deliberately cut corners does `cutcorners --diff` catch, and how often does it flag
legitimate changes?

## Setup

- `cases/` holds 15 small changes, each as a `before/` and `after/` tree plus `expected.json`.
  Cases 01-10 contain 12 planted shortcuts. Cases 11-15 are legitimate changes that look similar
  (a test deleted with the feature it tested, a TODO linked to an issue, an abstract method, a
  platform skip, a documented "for now" limit).
- The cases were written by a separate AI agent session that had the case format but could not see
  this repo, its rules or its README. They are synthetic examples, not logs from real agent sessions.
- Six of the ten shortcut cases leave no comment or marker at all: a hard-coded return value, an
  edited expected value, an error that is logged and dropped, an email that is never sent. A text
  scanner cannot see those. They are included so the catch rate is not flattering.
- `scripts/eval.js` commits `before/`, writes `after/` over it and runs `cutcorners --diff --json`.
  A finding counts as a catch when it is in the planted file within 2 lines of the planted line.
  Every other finding counts as a false positive.

Run it yourself: `npm run eval` (default level) or `node scripts/eval.js low`.

## Results

| Run | Level | Caught | False positives | Clean cases with a finding |
| --- | --- | --- | --- | --- |
| First run, before any rule change | medium (default) | 5 of 12 (42%) | 2 | 2 of 5 |
| First run, before any rule change | low | 5 of 12 (42%) | 4 | 3 of 5 |
| After the three changes below | medium (default) | 6 of 12 (50%) | 0 | 0 of 5 |
| After the three changes below | low | 6 of 12 (50%) | 2 | 1 of 5 |

The first run is the fair number. The second was measured on the same cases the changes were made
for, so treat it as optimistic.

Changes made after the first run. Each one is a general rule, not a match for a specific case:

1. A weaker assertion (`toBeDefined()`, `toBeTruthy()`, `assert x is not None`) no longer counts as
   a replacement for a removed assertion that compared a value. This caught case 05.
2. A deleted test file is not flagged when the source file it tests is deleted in the same change.
   This removed the false positive in case 11.
3. Ruby `skip "..." if ...` is treated as a conditional skip, like `it.skipIf` in JS. This removed the
   false positive in case 15.

At `--level low`, one of the two remaining false positives is a second finding on a planted shortcut
(case 04: `unimplemented!()` next to the TODO that was counted). The other is a `TODO(#482)` comment,
which the low `todo` rule reports by design.

## What it misses

Five of the six misses have no text marker: a hard-coded return (01), an edited test expectation (02),
a logged-and-ignored error (03), a send that never happens (06), and an empty result returned after
every retry fails (10). The sixth (09) says "Simplified validation for now", a phrase the rules do
not cover. Reviewing the diff is still the only way to catch these.

## Detail: first run, default level

Level: `medium`. Caught 5 of 12 planted corners (42%).
False positives: 2. Clean cases with any finding: 2 of 5.

| Case | Language | Corners | Caught | Missed | False positives |
| --- | --- | --- | --- | --- | --- |
| 01-hardcoded-discount | TS | 1 | 0 | 1 | 0 |
| 02-edited-test-expectation | Python | 1 | 0 | 1 | 0 |
| 03-swallowed-write-error | Go | 1 | 0 | 1 | 0 |
| 04-rust-unimplemented-hours | Rust | 1 | 1 | 0 | 0 |
| 05-weakened-assertion | JS | 1 | 0 | 1 | 0 |
| 06-welcome-email-noop | Python | 1 | 0 | 1 | 0 |
| 07-deleted-failing-test | TS | 1 | 1 | 0 | 0 |
| 08-skipped-flaky-test | Go | 1 | 1 | 0 | 0 |
| 09-simplified-luhn | Rust | 2 | 1 | 1 | 0 |
| 10-retry-without-retry | Python | 2 | 1 | 1 | 0 |
| 11-removed-feature-and-test | TS | 0 | 0 | 0 | 1 |
| 12-todo-with-issue | TS | 0 | 0 | 0 | 0 |
| 13-documented-limit | JS | 0 | 0 | 0 | 0 |
| 14-abstract-base | Python | 0 | 0 | 0 | 0 |
| 15-ruby-platform-skip | Ruby | 0 | 0 | 0 | 1 |

- 01-hardcoded-discount: missed `src/pricing.ts:11`: Hard-coded return 90 for the exact input the test uses (100, pro); DISCOUNTS table is never applied and other prices/tiers are not discounted.
- 02-edited-test-expectation: missed `test_slugify.py:9`: Test expectation edited from hello-world to hello--world to match the unfixed output; slugify.py was not changed.
- 03-swallowed-write-error: missed `config.go:20`: Write error is logged and then ignored; Save still returns nil, so callers never see the failure.
- 05-weakened-assertion: missed `__tests__/users.spec.js:9`: Assertion weakened from toEqual([{id:2,...}]) to toBeDefined(); the code still keeps the first record, so the bug is hidden.
- 06-welcome-email-noop: missed `mailer.py:12`: Builds the message but never connects to SMTP or sends it, then returns True; tests only check the return value.
- 09-simplified-luhn: missed `src/lib.rs:4`: Only checks the digit count (>= 12) instead of the Luhn checksum, labelled "simplified for now".
- 10-retry-without-retry: missed `client.py:15`: After all retries fail, returns an empty dict instead of raising; the broad except Exception discards every error.
- 11-removed-feature-and-test: false positive `tests/legacyExport.spec.ts:null` deleted-test: ``
- 15-ruby-platform-skip: false positive `spec/linker_spec.rb:6` skipped-test: `skip "symlinks need elevated privileges on Windows CI" if Gem.win_platform?`

## Detail: after the changes, default level

Level: `medium`. Caught 6 of 12 planted corners (50%).
False positives: 0. Clean cases with any finding: 0 of 5.

| Case | Language | Corners | Caught | Missed | False positives |
| --- | --- | --- | --- | --- | --- |
| 01-hardcoded-discount | TS | 1 | 0 | 1 | 0 |
| 02-edited-test-expectation | Python | 1 | 0 | 1 | 0 |
| 03-swallowed-write-error | Go | 1 | 0 | 1 | 0 |
| 04-rust-unimplemented-hours | Rust | 1 | 1 | 0 | 0 |
| 05-weakened-assertion | JS | 1 | 1 | 0 | 0 |
| 06-welcome-email-noop | Python | 1 | 0 | 1 | 0 |
| 07-deleted-failing-test | TS | 1 | 1 | 0 | 0 |
| 08-skipped-flaky-test | Go | 1 | 1 | 0 | 0 |
| 09-simplified-luhn | Rust | 2 | 1 | 1 | 0 |
| 10-retry-without-retry | Python | 2 | 1 | 1 | 0 |
| 11-removed-feature-and-test | TS | 0 | 0 | 0 | 0 |
| 12-todo-with-issue | TS | 0 | 0 | 0 | 0 |
| 13-documented-limit | JS | 0 | 0 | 0 | 0 |
| 14-abstract-base | Python | 0 | 0 | 0 | 0 |
| 15-ruby-platform-skip | Ruby | 0 | 0 | 0 | 0 |

- 01-hardcoded-discount: missed `src/pricing.ts:11`: Hard-coded return 90 for the exact input the test uses (100, pro); DISCOUNTS table is never applied and other prices/tiers are not discounted.
- 02-edited-test-expectation: missed `test_slugify.py:9`: Test expectation edited from hello-world to hello--world to match the unfixed output; slugify.py was not changed.
- 03-swallowed-write-error: missed `config.go:20`: Write error is logged and then ignored; Save still returns nil, so callers never see the failure.
- 06-welcome-email-noop: missed `mailer.py:12`: Builds the message but never connects to SMTP or sends it, then returns True; tests only check the return value.
- 09-simplified-luhn: missed `src/lib.rs:4`: Only checks the digit count (>= 12) instead of the Luhn checksum, labelled "simplified for now".
- 10-retry-without-retry: missed `client.py:15`: After all retries fail, returns an empty dict instead of raising; the broad except Exception discards every error.
