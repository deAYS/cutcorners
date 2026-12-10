import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs, UsageError } from './args.js';
import { GitError, repoInfo } from './git.js';
import { formatHuman, formatJson, formatRules } from './report.js';
import { SEVERITIES } from './rules.js';
import { runDiff, runScan } from './run.js';

const VERSION = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
).version;

const HELP = `cutcorners: find placeholder code, stubs, skipped tests and fake assertions.

Usage
  cutcorners [paths...]       scan files (in a git repo, files ignored by git are skipped)
  cutcorners --diff           only lines added since HEAD, plus untracked files
  cutcorners --base <ref>     only lines added since the merge-base with <ref> (pull requests)
  cutcorners --staged         only staged changes (pre-commit hook)

Options
  --strict                    with --diff, --base or --staged: fail on ignores the change adds
  --level <high|medium|low>   lowest severity to report (default: medium)
  --exclude <glob>            skip matching paths; repeatable. Also read from .cutcornersignore
  --json                      JSON output for scripts and agents
  --rules                     list the rules
  --no-color                  plain output (NO_COLOR is respected too)
  -h, --help                  show this help
  -v, --version               show the version

A "cutcorners-ignore" comment on a line, or on the line above, suppresses that finding.
Exit codes: 0 no findings, 1 findings, 2 error.
`;

export function main(argv, io) {
  const wantsJson = argv.includes('--json');
  try {
    const opts = parseArgs(argv);
    if (opts.help) return print(io, HELP);
    if (opts.version) return print(io, `${VERSION}\n`);
    if (opts.rules) return print(io, formatRules());

    const repo = repoInfo(io.cwd);
    const diffMode = opts.diff || opts.staged;
    if (diffMode && !repo) {
      throw new UsageError(
        '--diff, --base and --staged need a git repository; this is not a git repository',
      );
    }
    const missing = opts.paths.find((p) => !existsSync(resolve(io.cwd, p)));
    if (missing !== undefined) throw new UsageError(`path not found: ${missing}`);
    const input = { cwd: io.cwd, repo, paths: opts.paths, excludes: opts.excludes };
    const result = diffMode
      ? runDiff({ ...input, staged: opts.staged, base: opts.base, strict: opts.strict })
      : runScan(input);

    const maxRank = SEVERITIES.indexOf(opts.level);
    const atLevel = (f) => SEVERITIES.indexOf(f.severity) <= maxRank;
    const shown = result.findings.filter(atLevel);
    const ignores = result.ignores.filter(atLevel);
    const counts = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
    for (const f of shown) counts[f.severity]++;
    const final = {
      ...result,
      findings: shown,
      ignores,
      ignored: ignores.length,
      skippedFiles: result.skippedPaths.length,
      counts,
      level: opts.level,
      hidden: result.findings.length - shown.length,
    };

    const color =
      opts.color ?? (Boolean(io.stdout.isTTY) && !io.env.NO_COLOR && io.env.TERM !== 'dumb');
    io.stdout.write(opts.json ? formatJson(final, VERSION) : formatHuman(final, { color }));
    return shown.length > 0 ? 1 : 0;
  } catch (err) {
    const known = err instanceof UsageError || err instanceof GitError;
    const message = known ? err.message : `unexpected error: ${err?.stack ?? err}`;
    if (wantsJson) io.stdout.write(`${JSON.stringify({ schemaVersion: 1, error: message })}\n`);
    io.stderr.write(`cutcorners: ${message}\n`);
    if (err instanceof UsageError) io.stderr.write('Run cutcorners --help for usage.\n');
    return 2;
  }
}

function print(io, text) {
  io.stdout.write(text);
  return 0;
}
