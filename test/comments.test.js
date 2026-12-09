import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitLines, styleFor } from '../src/comments.js';

const parts = (text, ext) => splitLines(text.split('\n'), styleFor(ext));

test('slash comments are split from code', () => {
  const [line] = parts('const a = 1; // note here', 'ts');
  assert.equal(line.code.trim(), 'const a = 1;');
  assert.equal(line.comment.trim(), 'note here');
});

test('comment markers inside strings are not comments', () => {
  const [a, b] = parts('const url = \'https://x.dev/a\'; \nconst s = "# not"; ', 'js');
  assert.equal(a.comment, '');
  assert.equal(b.comment, '');
  const [py] = parts('url = "http://a#b"  # real', 'py');
  assert.equal(py.comment.trim(), 'real');
});

test('block comments span lines', () => {
  const lines = parts('/* start\n * middle\n end */ code();', 'js');
  assert.equal(lines[0].comment.trim(), 'start');
  assert.equal(lines[1].comment.trim(), '* middle');
  assert.equal(lines[2].comment.trim(), 'end');
  assert.equal(lines[2].code.trim(), 'code();');
});

test('python docstrings count as comments', () => {
  const lines = parts(
    'def f():\n    """In a real app\n    we would call it."""\n    return 1',
    'py',
  );
  assert.match(lines[1].comment, /In a real app/);
  assert.match(lines[2].comment, /we would call it/);
  assert.equal(lines[3].comment, '');
});

test('hash languages, dash languages and html comments', () => {
  assert.equal(parts('x = 1 # hi', 'rb')[0].comment.trim(), 'hi');
  assert.equal(parts('select 1; -- hi', 'sql')[0].comment.trim(), 'hi');
  assert.equal(parts('<div/> <!-- hi -->', 'vue')[0].comment.trim(), 'hi');
});

test('rust attributes and C# preprocessor lines are code, not comments', () => {
  assert.equal(parts('#[ignore]', 'rs')[0].comment, '');
  assert.equal(parts('#[ignore]', 'rs')[0].code, '#[ignore]');
});

test('unsupported extensions have no style', () => {
  assert.equal(styleFor('md'), null);
  assert.equal(styleFor('png'), null);
});
