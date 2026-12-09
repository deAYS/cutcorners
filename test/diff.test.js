import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff } from '../src/diff.js';

const SAMPLE = [
  'diff --git a/src/pay.ts b/src/pay.ts',
  'index 1111111..2222222 100644',
  '--- a/src/pay.ts',
  '+++ b/src/pay.ts',
  '@@ -3,0 +4,2 @@ export function pay() {',
  '+  // In a real app this would call Stripe',
  '+  return true;',
  '@@ -10,2 +12,1 @@',
  '-  expect(a).toBe(1);',
  '-  expect(b).toBe(2);',
  '+  done();',
  'diff --git a/src/new file.ts b/src/new file.ts',
  'new file mode 100644',
  '--- /dev/null',
  '+++ b/src/new file.ts',
  '@@ -0,0 +1 @@',
  '+todo();',
  '\\ No newline at end of file',
  'diff --git a/test/old.test.js b/test/old.test.js',
  'deleted file mode 100644',
  '--- a/test/old.test.js',
  '+++ /dev/null',
  '@@ -1 +0,0 @@',
  "-it('works', () => {});",
  'diff --git a/a.js b/b.js',
  'similarity index 100%',
  'rename from a.js',
  'rename to b.js',
  'diff --git a/img.png b/img.png',
  'Binary files a/img.png and b/img.png differ',
  'diff --git "a/src/q\\"x.ts" "b/src/q\\"x.ts"',
  '--- "a/src/q\\"x.ts"',
  '+++ "b/src/q\\"x.ts"',
  '@@ -1 +1 @@',
  '-a',
  '+b',
].join('\n');

const byPath = (entries) => Object.fromEntries(entries.map((e) => [e.path, e]));

test('modified file: added line numbers and removed lines', () => {
  const pay = byPath(parseDiff(SAMPLE))['src/pay.ts'];
  assert.equal(pay.status, 'M');
  assert.deepEqual([...pay.added], [4, 5, 12]);
  assert.deepEqual(
    pay.removed.map((r) => [r.line, r.text]),
    [
      [12, '  expect(a).toBe(1);'],
      [12, '  expect(b).toBe(2);'],
    ],
  );
});

test('new, deleted, renamed and binary files', () => {
  const files = byPath(parseDiff(SAMPLE));
  assert.equal(files['src/new file.ts'].status, 'A');
  assert.deepEqual([...files['src/new file.ts'].added], [1]);
  assert.equal(files['test/old.test.js'].status, 'D');
  assert.equal(files['test/old.test.js'].removed.length, 1);
  assert.equal(files['b.js'].status, 'R');
  assert.equal(files['b.js'].oldPath, 'a.js');
  assert.equal(files['img.png'].binary, true);
});

test('quoted paths are unquoted', () => {
  const files = byPath(parseDiff(SAMPLE));
  assert.ok(files['src/q"x.ts'], Object.keys(files).join(', '));
});

test('CRLF diff text parses the same', () => {
  const files = byPath(parseDiff(SAMPLE.replace(/\n/g, '\r\n')));
  assert.deepEqual([...files['src/pay.ts'].added], [4, 5, 12]);
});

test('empty diff gives no entries', () => {
  assert.deepEqual(parseDiff(''), []);
});
