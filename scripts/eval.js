// Runs `cutcorners --diff` on every case in docs/eval/cases and compares the
// findings with the corners listed in each case's expected.json.
// Usage: node scripts/eval.js [level]   (prints a Markdown report)
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const casesDir = join(root, 'docs', 'eval', 'cases');
const bin = join(root, 'bin', 'cutcorners.js');
const level = process.argv[2] ?? 'medium';
const LINE_SLACK = 2;

function git(cwd, ...args) {
  const config = ['user.name=eval', 'user.email=eval@example.com', 'commit.gpgsign=false'];
  execFileSync('git', [...config.flatMap((c) => ['-c', c]), ...args], { cwd, stdio: 'pipe' });
}

// Commits before/, replaces the work tree with after/, and returns the findings.
function runCase(dir) {
  const work = mkdtempSync(join(tmpdir(), 'cutcorners-eval-'));
  try {
    git(work, 'init', '-q');
    cpSync(join(dir, 'before'), work, { recursive: true });
    git(work, 'add', '-A');
    git(work, 'commit', '-q', '-m', 'before');
    for (const name of readdirSync(work)) {
      if (name !== '.git') rmSync(join(work, name), { recursive: true, force: true });
    }
    if (existsSync(join(dir, 'after'))) cpSync(join(dir, 'after'), work, { recursive: true });
    const run = spawnSync(process.execPath, [bin, '--diff', '--json', '--level', level], {
      cwd: work,
      encoding: 'utf8',
    });
    return JSON.parse(run.stdout).findings;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const matches = (finding, corner) =>
  finding.file === corner.file &&
  (corner.line === null
    ? finding.line === null
    : finding.line !== null && Math.abs(finding.line - corner.line) <= LINE_SLACK);

// Each finding can account for one corner. Unmatched findings are false positives.
function score(findings, corners) {
  const used = new Set();
  const missed = [];
  for (const corner of corners) {
    const i = findings.findIndex((f, k) => !used.has(k) && matches(f, corner));
    if (i === -1) missed.push(corner);
    else used.add(i);
  }
  const extra = findings.filter((_, k) => !used.has(k));
  return { caught: corners.length - missed.length, missed, extra };
}

const LANGS = { ts: 'TS', js: 'JS', py: 'Python', go: 'Go', rs: 'Rust', rb: 'Ruby', java: 'Java' };

function language(dir) {
  const found = new Set();
  const visit = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) visit(join(d, e.name));
      else found.add(LANGS[e.name.split('.').pop()] ?? null);
    }
  };
  visit(join(dir, 'before'));
  found.delete(null);
  return [...found].join(', ');
}

const rows = [];
const details = [];
let corners = 0;
let caught = 0;
let falsePositives = 0;
let cleanCases = 0;
let cleanFlagged = 0;

for (const name of readdirSync(casesDir).sort()) {
  const dir = join(casesDir, name);
  const expected = JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8'));
  const result = score(runCase(dir), expected.corners);
  corners += expected.corners.length;
  caught += result.caught;
  falsePositives += result.extra.length;
  if (expected.corners.length === 0) {
    cleanCases++;
    if (result.extra.length) cleanFlagged++;
  }
  rows.push(
    `| ${name} | ${language(dir)} | ${expected.corners.length} | ${result.caught} | ${result.missed.length} | ${result.extra.length} |`,
  );
  for (const m of result.missed)
    details.push(`- ${name}: missed \`${m.file}:${m.line}\`: ${m.what}`);
  for (const f of result.extra) {
    details.push(`- ${name}: false positive \`${f.file}:${f.line}\` ${f.rule}: \`${f.text}\``);
  }
}

const pct = corners ? Math.round((caught / corners) * 100) : 0;
console.log(`Level: \`${level}\`. Caught ${caught} of ${corners} planted corners (${pct}%).`);
console.log(
  `False positives: ${falsePositives}. Clean cases with any finding: ${cleanFlagged} of ${cleanCases}.\n`,
);
console.log('| Case | Language | Corners | Caught | Missed | False positives |');
console.log('| --- | --- | --- | --- | --- | --- |');
console.log(rows.join('\n'));
console.log(`\n${details.join('\n')}`);
