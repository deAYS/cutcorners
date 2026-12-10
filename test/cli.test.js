import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'cutcorners.js');
const dirs = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

function tmp() {
  const d = mkdtempSync(join(tmpdir(), 'cutcorners-'));
  dirs.push(d);
  return d;
}

function write(dir, rel, content) {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), content);
}

function git(dir, ...args) {
  return execFileSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
    { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

function repo() {
  const d = tmp();
  git(d, 'init', '-q', '-b', 'main');
  return d;
}

function commitAll(dir, msg = 'c') {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', msg);
}

function run(cwd, ...args) {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', GIT_CEILING_DIRECTORIES: tmpdir() },
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const json = (cwd, ...args) => {
  const r = run(cwd, '--json', ...args);
  return { ...r, data: JSON.parse(r.out) };
};

const PLACEHOLDER = 'export function pay() {\n  // In a real app this would call Stripe\n}\n';

test('scans a plain folder and exits 1 on findings', () => {
  const d = tmp();
  write(d, 'src/pay.ts', PLACEHOLDER);
  const r = run(d);
  assert.equal(r.code, 1, r.err);
  assert.match(r.out, /src\/pay\.ts/);
  assert.match(r.out, /2\s+high\s+placeholder/);
  assert.match(r.out, /1 finding in 1 file/);
});

test('--json output has a stable shape', () => {
  const d = tmp();
  write(d, 'src/pay.ts', PLACEHOLDER);
  const { code, data } = json(d);
  assert.equal(code, 1);
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.tool.name, 'cutcorners');
  assert.equal(data.mode, 'scan');
  assert.equal(data.base, null);
  assert.equal(data.filesScanned, 1);
  assert.deepEqual(data.counts, { high: 1, medium: 0, low: 0 });
  assert.deepEqual(data.findings[0], {
    file: 'src/pay.ts',
    line: 2,
    rule: 'placeholder',
    severity: 'high',
    message: 'placeholder comment',
    text: '// In a real app this would call Stripe',
  });
});

test('clean run exits 0 and says it is not proof', () => {
  const d = tmp();
  write(d, 'src/ok.ts', 'export const a = 1;\n');
  const r = run(d);
  assert.equal(r.code, 0);
  assert.match(r.out, /No findings/);
  assert.match(r.out, /does not prove/);
});

test('low findings are hidden by default and counted', () => {
  const d = tmp();
  write(d, 'src/a.ts', '// TODO: tidy\nexport const a = 1;\n');
  const r = run(d);
  assert.equal(r.code, 0);
  assert.match(r.out, /1 low finding hidden/);
  assert.equal(run(d, '--level', 'low').code, 1);
});

test('git repo: .gitignore, node_modules, .cutcornersignore and --exclude', () => {
  const d = repo();
  write(d, '.gitignore', 'ignored.ts\n');
  write(d, 'ignored.ts', PLACEHOLDER);
  write(d, 'node_modules/x/index.js', PLACEHOLDER);
  write(d, '.cutcornersignore', '# fixtures\nfixtures/**\n');
  write(d, 'fixtures/a.ts', PLACEHOLDER);
  write(d, 'gen/b.ts', PLACEHOLDER);
  write(d, 'src/pay.ts', PLACEHOLDER);
  const { data } = json(d, '--exclude', 'gen/**');
  assert.deepEqual(
    data.findings.map((f) => f.file),
    ['src/pay.ts'],
  );
});

test('path arguments limit the scan', () => {
  const d = tmp();
  write(d, 'src/pay.ts', PLACEHOLDER);
  write(d, 'lib/pay.ts', PLACEHOLDER);
  const { data } = json(d, 'lib');
  assert.deepEqual(
    data.findings.map((f) => f.file),
    ['lib/pay.ts'],
  );
});

test('--diff reports only added lines, including untracked files', () => {
  const d = repo();
  write(d, 'src/pay.ts', PLACEHOLDER);
  write(d, 'src/cart.test.ts', "it('adds', () => {\n  expect(add(1)).toBe(1);\n});\n");
  commitAll(d);
  write(d, 'src/cart.test.ts', "it.only('adds', () => {\n  expect(add(1)).toBe(1);\n});\n");
  write(d, 'src/new.ts', "throw new Error('not implemented');\n");
  const { code, data } = json(d, '--diff');
  assert.equal(code, 1);
  assert.equal(data.mode, 'diff');
  assert.equal(data.base.ref, 'HEAD');
  assert.deepEqual(
    data.findings.map((f) => [f.file, f.line, f.rule]),
    [
      ['src/cart.test.ts', 1, 'focused-test'],
      ['src/new.ts', 1, 'stub'],
    ],
  );
});

test('--diff flags removed assertions and deleted test files', () => {
  const d = repo();
  write(
    d,
    'src/cart.test.ts',
    "it('adds', () => {\n  expect(a).toBe(1);\n  expect(b).toBe(2);\n  expect(c).toBe(3);\n});\n",
  );
  write(d, 'src/old.test.ts', "it('old', () => {\n  expect(1 + 1).toBe(2);\n});\n");
  commitAll(d);
  write(d, 'src/cart.test.ts', "it('adds', () => {\n  expect(a).toBe(1);\n});\n");
  git(d, 'rm', '-q', 'src/old.test.ts');
  const { data } = json(d, '--diff');
  const rules = data.findings.map((f) => [f.file, f.rule, f.line]);
  assert.deepEqual(rules, [
    ['src/cart.test.ts', 'removed-asserts', 3],
    ['src/old.test.ts', 'deleted-test', null],
  ]);
  assert.match(data.findings[0].message, /2 assertion lines removed, 0 added/);
});

test('an always-true assertion does not make up for a removed one', () => {
  const d = repo();
  write(d, 'src/a.test.ts', "it('a', () => {\n  expect(total).toBe(42);\n});\n");
  commitAll(d);
  write(d, 'src/a.test.ts', "it('a', () => {\n  expect(true).toBe(true);\n});\n");
  const { data } = json(d, '--diff');
  assert.deepEqual(
    data.findings.map((f) => [f.rule, f.message]),
    [
      ['fake-assert', 'assertion that is always true'],
      ['removed-asserts', '1 assertion line removed, 0 added'],
    ],
  );
});

test('a weaker assertion does not make up for a removed strict one', () => {
  const d = repo();
  write(d, 'src/a.test.ts', "it('a', () => {\n  expect(result).toEqual([{ id: 2 }]);\n});\n");
  commitAll(d);
  write(d, 'src/a.test.ts', "it('a', () => {\n  expect(result).toBeDefined();\n});\n");
  const { data } = json(d, '--diff');
  assert.deepEqual(
    data.findings.map((f) => [f.rule, f.message]),
    [['removed-asserts', '1 assertion line removed, 0 added']],
  );
});

test('deleting a test together with the code it tests is not flagged', () => {
  const d = repo();
  write(d, 'src/legacyExport.ts', 'export const x = 1;\n');
  write(d, 'tests/legacyExport.spec.ts', "it('x', () => {\n  expect(x).toBe(1);\n});\n");
  write(d, 'tests/other.spec.ts', "it('y', () => {\n  expect(1 + 1).toBe(2);\n});\n");
  commitAll(d);
  git(d, 'rm', '-q', 'src/legacyExport.ts', 'tests/legacyExport.spec.ts', 'tests/other.spec.ts');
  const { data } = json(d, '--diff');
  assert.deepEqual(
    data.findings.map((f) => [f.file, f.rule]),
    [['tests/other.spec.ts', 'deleted-test']],
  );
});

test('--staged only looks at staged changes', () => {
  const d = repo();
  write(d, 'src/a.ts', 'export const a = 1;\n');
  commitAll(d);
  write(d, 'src/a.ts', "export const a = 1;\nthrow new Error('TODO');\n");
  git(d, 'add', 'src/a.ts');
  write(d, 'src/a.ts', "export const a = 1;\nthrow new Error('TODO');\n// In a real app, more\n");
  write(d, 'src/b.ts', "throw new Error('TODO');\n");
  const { data } = json(d, '--staged');
  assert.equal(data.mode, 'staged');
  assert.deepEqual(
    data.findings.map((f) => [f.file, f.line, f.rule]),
    [['src/a.ts', 2, 'stub']],
  );
});

test('--base compares against the merge-base with a branch', () => {
  const d = repo();
  write(d, 'src/a.ts', '// In a real app, old corner\n');
  commitAll(d);
  git(d, 'checkout', '-q', '-b', 'feature');
  write(d, 'src/b.ts', '// In a real app, new corner\n');
  commitAll(d);
  const { data } = json(d, '--base', 'main');
  assert.equal(data.mode, 'diff');
  assert.equal(data.base.ref, 'main');
  assert.match(data.base.sha, /^[0-9a-f]{40,64}$/);
  assert.deepEqual(
    data.findings.map((f) => f.file),
    ['src/b.ts'],
  );
});

test('--diff in a repo with no commits treats files as added', () => {
  const d = repo();
  write(d, 'src/a.ts', "throw new Error('TODO');\n");
  const { code, data } = json(d, '--diff');
  assert.equal(code, 1);
  assert.deepEqual(
    data.findings.map((f) => f.file),
    ['src/a.ts'],
  );
});

test('running from a subdirectory prints paths relative to it', () => {
  const d = repo();
  write(d, '.cutcornersignore', 'src/skip/**\n');
  write(d, 'src/pay.ts', PLACEHOLDER);
  write(d, 'src/skip/x.ts', PLACEHOLDER);
  commitAll(d);
  const { data } = json(join(d, 'src'));
  assert.deepEqual(
    data.findings.map((f) => f.file),
    ['pay.ts'],
  );
  write(d, 'src/new.ts', PLACEHOLDER);
  const diff = json(join(d, 'src'), '--diff');
  assert.deepEqual(
    diff.data.findings.map((f) => f.file),
    ['new.ts'],
  );
});

test('ignored findings are counted in the summary', () => {
  const d = tmp();
  write(d, 'src/a.ts', '// In a real app, x  cutcorners-ignore\n');
  const r = run(d);
  assert.equal(r.code, 0);
  assert.match(r.out, /1 ignored/);
  assert.equal(json(d).data.ignored, 1);
});

test('every ignored finding and skipped file is listed', () => {
  const d = tmp();
  write(
    d,
    'src/a.ts',
    "// In a real app, x  cutcorners-ignore\n// cutcorners-ignore: demo\nit.only('x')\n",
  );
  write(d, 'src/b.ts', "// cutcorners-ignore-file\nthrow new Error('TODO');\n");
  const r = run(d);
  assert.equal(r.code, 0);
  assert.match(r.out, /Ignored with cutcorners-ignore:\n\s+src\/a\.ts:1\s+placeholder/);
  assert.match(r.out, /src\/a\.ts:3\s+focused-test/);
  assert.match(r.out, /Skipped with cutcorners-ignore-file:\n\s+src\/b\.ts/);
  const { data } = json(d);
  assert.deepEqual(
    data.ignores.map((f) => [f.file, f.line, f.rule]),
    [
      ['src/a.ts', 1, 'placeholder'],
      ['src/a.ts', 3, 'focused-test'],
    ],
  );
  assert.deepEqual(data.skippedPaths, ['src/b.ts']);
});

test('--strict fails on ignores added in the diff', () => {
  const d = repo();
  write(d, 'src/a.ts', 'export const a = 1;\n');
  write(d, '.cutcornersignore', 'gen/**\n');
  commitAll(d);
  write(d, 'src/a.ts', 'export const a = 1;\n// In a real app, x  cutcorners-ignore\n');
  write(d, '.cutcornersignore', 'gen/**\n# hide this\nlib/**\n');

  const loose = json(d, '--diff');
  assert.equal(loose.code, 0);

  const strict = json(d, '--diff', '--strict');
  assert.equal(strict.code, 1);
  assert.deepEqual(
    strict.data.findings.map((f) => [f.file, f.line, f.rule]),
    [
      ['.cutcornersignore', 3, 'added-ignore'],
      ['src/a.ts', 2, 'added-ignore'],
    ],
  );
});

test('--strict needs a diff mode', () => {
  const r = run(tmp(), '--strict');
  assert.equal(r.code, 2);
  assert.match(r.err, /--strict needs --diff, --base or --staged/);
});

test('skipped and excluded files are counted', () => {
  const d = tmp();
  write(d, 'src/a.ts', "// cutcorners-ignore-file\nthrow new Error('TODO');\n");
  write(d, 'gen/b.ts', "throw new Error('TODO');\n");
  write(d, 'gen/notes.md', 'not source\n');
  const r = run(d, '--exclude', 'gen/**');
  assert.equal(r.code, 0);
  assert.match(r.out, /1 file skipped by cutcorners-ignore-file/);
  assert.match(r.out, /1 file excluded by \.cutcornersignore or --exclude/);
  const { data } = json(d, '--exclude', 'gen/**');
  assert.equal(data.skippedFiles, 1);
  assert.equal(data.excludedFiles, 1);
});

test('--diff with nothing changed points at --base', () => {
  const d = repo();
  write(d, 'src/a.ts', '// In a real app, x\n');
  commitAll(d);
  const r = run(d, '--diff');
  assert.equal(r.code, 0);
  assert.match(r.out, /--base/);
});

test('a path that does not exist is an error', () => {
  const d = tmp();
  const r = run(d, 'nothere.ts');
  assert.equal(r.code, 2);
  assert.match(r.err, /path not found: nothere\.ts/);
});

test('outside git, every file is scanned and the summary says so', () => {
  const d = tmp();
  write(d, '.gitignore', 'secret.ts\n');
  write(d, 'secret.ts', PLACEHOLDER);
  const r = run(d);
  assert.equal(r.code, 1);
  assert.match(r.out, /not a git repository/);
});

test('errors exit 2 with a message', () => {
  const d = tmp();
  const outside = run(d, '--diff');
  assert.equal(outside.code, 2);
  assert.match(outside.err, /not a git repository/);

  const r = repo();
  write(r, 'a.ts', 'a\n');
  commitAll(r);
  const badRef = run(r, '--base', 'origin/nope');
  assert.equal(badRef.code, 2);
  assert.match(badRef.err, /fetch-depth: 0/);

  const badFlag = run(d, '--nope');
  assert.equal(badFlag.code, 2);
  assert.match(badFlag.err, /unknown option --nope/);

  const asJson = run(d, '--json', '--level', 'loud');
  assert.equal(asJson.code, 2);
  assert.match(JSON.parse(asJson.out).error, /--level/);
});

test('--version, --help and --rules', () => {
  const d = tmp();
  assert.match(run(d, '--version').out.trim(), /^\d+\.\d+\.\d+$/);
  assert.match(run(d, '--help').out, /--diff/);
  const rules = run(d, '--rules');
  assert.equal(rules.code, 0);
  assert.match(rules.out, /placeholder/);
  assert.match(rules.out, /removed-asserts/);
});
