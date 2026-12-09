import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchesAny } from '../src/glob.js';

test('pattern without a slash matches a name at any depth', () => {
  assert.ok(matchesAny('src/app.min.js', ['*.min.js']));
  assert.ok(matchesAny('a/fixtures/b.ts', ['fixtures']));
  assert.ok(!matchesAny('src/app.js', ['*.min.js']));
});

test('pattern with a slash is anchored to the root', () => {
  assert.ok(matchesAny('test/a.js', ['test/**']));
  assert.ok(matchesAny('test/x/y.js', ['test/**']));
  assert.ok(!matchesAny('src/test/a.js', ['test/**']));
  assert.ok(matchesAny('src/vendor/lib.js', ['src/vendor']));
  assert.ok(matchesAny('src/vendor/lib.js', ['/src/vendor/']));
});

test('* stays inside one segment, ** crosses segments', () => {
  assert.ok(!matchesAny('src/a/b.js', ['src/*.js']));
  assert.ok(matchesAny('src/b.js', ['src/*.js']));
  assert.ok(matchesAny('src/a/b.js', ['src/**/*.js']));
  assert.ok(matchesAny('src/b.js', ['src/**/*.js']));
});

test('? matches one character and dots are literal', () => {
  assert.ok(matchesAny('a1.js', ['a?.js']));
  assert.ok(!matchesAny('abjs', ['a?.js']));
  assert.ok(!matchesAny('axjs', ['a.js']));
});

test('blank patterns and comments are ignored', () => {
  assert.ok(!matchesAny('src/a.js', ['', '   ', '# src/a.js']));
});
