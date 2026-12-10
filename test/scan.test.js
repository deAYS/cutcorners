import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTestFile } from '../src/paths.js';
import { scanText } from '../src/scan.js';

const rules = (text, path) => scanText(text, path).findings.map((f) => f.rule);
const one = (text, path) => rules(text, path)[0] ?? null;

test('placeholder phrases in comments', () => {
  assert.equal(one('// In a real app, this would call Stripe', 'src/pay.ts'), 'placeholder');
  assert.equal(one("# In a real implementation, we'd query the table", 'a.py'), 'placeholder');
  assert.equal(one('// This is a simplified implementation', 'src/a.js'), 'placeholder');
  assert.equal(one('// TODO: implement the actual upload', 'src/a.js'), 'placeholder');
  assert.equal(one('// Replace with your actual API key', 'src/a.js'), 'placeholder');
  assert.equal(one('// simulate network delay', 'src/a.js'), 'placeholder');
  assert.equal(one('// For now, just return the first item', 'src/a.js'), 'placeholder');
  assert.equal(one('/* mock response */', 'src/a.js'), 'placeholder');
  assert.equal(one('    """In a real app this would hit the API."""', 'a.py'), 'placeholder');
});

test('placeholder ignores strings and ordinary comments', () => {
  assert.equal(one('const msg = "in a real app this would";', 'src/a.js'), null);
  assert.equal(one('// Real implementation lives in core.ts', 'src/a.js'), null);
  assert.equal(one('// For now we support two formats', 'src/a.js'), null);
  assert.equal(one('// mock response', 'src/a.test.js'), null);
});

test('placeholder stays quiet on ordinary documentation comments', () => {
  for (const line of [
    '// Not implemented by Safari, so we polyfill it',
    '// the function is not implemented by the vendor',
    '// You will need to call init() first',
    "// You'll need to connect a database first",
    '// for now, we use a proxy',
    '// Returns a placeholder value if missing',
    '// input placeholder for the search box',
    '// This is a simplified version of the algorithm',
    '// the endpoint will actually send the email',
  ]) {
    assert.equal(one(line, 'src/a.ts'), null, line);
  }
  assert.equal(one('// Not implemented yet', 'src/a.ts'), 'placeholder');
  assert.equal(one('// TODO: not implemented', 'src/a.ts'), 'placeholder');
  assert.equal(one('// In production this would actually call the API', 'src/a.ts'), 'placeholder');
});

test('placeholder stays quiet on comments seen in vscode, django and tokio', () => {
  const quiet = [
    ['// Subclasses must implement this to create their own format', 'src/a.ts'],
    ['// Providers can implement this method and return partial results', 'src/a.ts'],
    ['UNKNOWN = 65533, // UTF placeholder code', 'src/a.ts'],
    ['// The icon is the placeholder until the thumbnail is ready', 'src/a.ts'],
    ['// Find a matching mock response', 'src/a.ts'],
    ['/** Simulated latency applied to all calls */', 'src/a.ts'],
    ['// Browser stub implementation of the power service', 'src/a.ts'],
    ["// Can't actually implement this in prod", 'src/a.ts'],
    ['can_alter_geometry_field = False  # Not implemented', 'a.py'],
    ['//! A mock implementation of the types in `latency`', 'src/metrics/latency_mock.rs'],
  ];
  for (const [line, path] of quiet) assert.equal(one(line, path), null, line);
});

test('placeholder still catches deferred work', () => {
  const loud = [
    ['// TODO: Implement this', 'src/a.ts'],
    ['// implement me if the option is set', 'src/a.ts'],
    ['    pass  # not implemented', 'a.py'],
    ['  return null; // not implemented', 'src/a.ts'],
    ['// Simulate API call', 'src/a.ts'],
    ['// mock data for now', 'src/a.ts'],
    ['return users; // using fake data', 'src/a.ts'],
  ];
  for (const [line, path] of loud) assert.equal(one(line, path), 'placeholder', line);
});

test('stubs in test files and mock folders are test doubles, not stubs', () => {
  assert.equal(one("throw new Error('Not implemented in test');", 'src/a.test.ts'), null);
  assert.equal(one('    let x: T = todo!();', 'tests/a.rs'), null);
  assert.equal(one("throw new Error('not implemented');", 'src/__mocks__/api.ts'), null);
});

test('test rules ignore code inside string literals', () => {
  assert.equal(one("  `suite('a', () => { test.skip('c', () => {}); })`,", 'a.test.ts'), null);
  assert.equal(one("    '\\t\\tassert.ok(true);',", 'a.test.js'), null);
  assert.equal(one('  code: "it.only(\'x\')",', 'a.test.js'), null);
});

test('python triple-quoted strings that do not start a line are strings', () => {
  const text =
    'PROMPT = """\nIf the feature is not implemented, say so.\nFor now, just return the text.\n"""';
  assert.deepEqual(rules(text, 'a.py'), []);
  assert.deepEqual(rules('sql = """select 1 -- placeholder data"""', 'a.py'), []);
});

test('rust lifetimes do not hide a trailing comment', () => {
  const line = "fn f<'a>(x: &'a str) -> &'a str { x } // In a real app, this would call the API";
  assert.equal(one(line, 'src/lib.rs'), 'placeholder');
  assert.equal(one("let c = '/'; // In a real app, more", 'src/lib.rs'), 'placeholder');
});

test('stub bodies across languages', () => {
  assert.equal(one('    todo!()', 'src/lib.rs'), 'stub');
  assert.equal(one('    unimplemented!("later")', 'src/lib.rs'), 'not-implemented');
  assert.equal(one('fun f(): Int = TODO("later")', 'A.kt'), 'stub');
  assert.equal(one('throw new NotImplementedException();', 'A.cs'), 'stub');
  assert.equal(one("throw new Error('Not implemented');", 'src/a.ts'), 'stub');
  assert.equal(one('throw new Error("not yet implemented")', 'src/a.ts'), 'stub');
  assert.equal(one('\tpanic("not implemented")', 'main.go'), 'stub');
  assert.equal(one('fatalError("Not implemented")', 'A.swift'), 'stub');
  assert.equal(one('    raise NotImplementedError("TODO")', 'a.py'), 'stub');
  assert.equal(one('    raise NotImplementedError', 'a.py'), 'not-implemented');
  assert.equal(one("throw new Error('Invalid input');", 'src/a.ts'), null);
  assert.equal(one('const TODO = 1;', 'src/a.ts'), null);
});

test('focused tests', () => {
  assert.equal(one("it.only('adds', () => {", 'src/cart.test.ts'), 'focused-test');
  assert.equal(one("test.describe.only('x', () => {", 'e2e/a.spec.ts'), 'focused-test');
  assert.equal(one("fit('adds', () => {", 'src/cart.test.ts'), 'focused-test');
  assert.equal(one('fit(bounds);', 'src/layout.ts'), null);
  assert.equal(one('it.only.each([1, 2])("x %i", (n) => {', 'a.test.ts'), 'focused-test');
});

test('skipped tests', () => {
  assert.equal(one("it.skip('adds', () => {", 'src/cart.test.ts'), 'skipped-test');
  assert.equal(one("test.todo('handles refunds')", 'src/cart.test.ts'), 'skipped-test');
  assert.equal(one('describe.skip.each([1])("x", () => {', 'a.test.ts'), 'skipped-test');
  assert.equal(one("test.fixme('pays', async () => {", 'e2e/pay.spec.ts'), 'skipped-test');
  assert.equal(one('it.skipIf(isWindows)("x", () => {', 'a.test.ts'), null);
  assert.equal(one('    skip "flaky"', 'spec/linker_spec.rb'), 'skipped-test');
  assert.equal(one('    skip "needs admin" if Gem.win_platform?', 'spec/linker_spec.rb'), null);
  assert.equal(one("xit('adds', () => {", 'spec/cart_spec.js'), 'skipped-test');
  assert.equal(one('@pytest.mark.skip(reason="flaky")', 'tests/test_cart.py'), 'skipped-test');
  assert.equal(one('@pytest.mark.skipif(sys.platform == "win32", reason="x")', 'test_a.py'), null);
  assert.equal(one('\tt.Skip("flaky")', 'cart_test.go'), 'skipped-test');
  assert.equal(one('#[ignore]', 'tests/cart.rs'), 'skipped-test');
  assert.equal(one('  @Disabled', 'src/test/java/CartTest.java'), 'skipped-test');
  assert.equal(one('[Fact(Skip = "flaky")]', 'CartTests.cs'), 'skipped-test');
});

test('always-true assertions', () => {
  assert.equal(one('expect(true).toBe(true);', 'a.test.js'), 'fake-assert');
  assert.equal(one('  expect(1).toEqual(1)', 'a.test.ts'), 'fake-assert');
  assert.equal(one('    assert True', 'tests/test_a.py'), 'fake-assert');
  assert.equal(one('        self.assertEqual(1, 1)', 'tests/test_a.py'), 'fake-assert');
  assert.equal(one('assertTrue(true);', 'src/test/java/ATest.java'), 'fake-assert');
  assert.equal(one('    assert!(true);', 'tests/a.rs'), 'fake-assert');
  assert.equal(one('expect(result).toBe(true);', 'a.test.js'), null);
  assert.equal(one('expect(true).toBe(true);', 'src/a.js'), null);
});

test('swallowed errors', () => {
  assert.equal(one('try { save() } catch (e) {}', 'src/a.ts'), 'empty-catch');
  assert.deepEqual(rules('} catch (err) {\n}', 'src/a.ts'), ['empty-catch']);
  assert.deepEqual(rules('try:\n    save()\nexcept Exception:\n    pass', 'a.py'), ['empty-catch']);
  assert.equal(one('except: pass', 'a.py'), 'empty-catch');
  assert.equal(one('if err != nil {}', 'a.go'), 'empty-catch');
  assert.equal(one('promise.catch(() => {})', 'src/a.js'), 'empty-catch');
  assert.equal(one('} catch (e) { log(e) }', 'src/a.ts'), null);
});

test('silenced checks', () => {
  assert.equal(one('// @ts-ignore', 'src/a.ts'), 'silenced-check');
  assert.equal(one('// eslint-disable-next-line', 'src/a.ts'), 'silenced-check');
  assert.equal(one('/* eslint-disable */', 'src/a.ts'), 'silenced-check');
  assert.equal(one('// eslint-disable-next-line no-console', 'src/a.ts'), null);
  assert.equal(one('x = f()  # type: ignore', 'a.py'), 'silenced-check');
  assert.equal(one('x = f()  # type: ignore[attr-defined]', 'a.py'), null);
  assert.equal(one('import os  # noqa', 'a.py'), 'silenced-check');
  assert.equal(one('import os  # noqa: F401', 'a.py'), null);
});

test('mock data outside tests and mock folders', () => {
  assert.equal(one('const mockUsers = [', 'src/api.ts'), 'mock-data');
  assert.equal(one('FAKE_ORDERS = [', 'app/api.py'), 'mock-data');
  assert.equal(one('const bio = "Lorem ipsum dolor sit amet";', 'src/a.ts'), 'mock-data');
  assert.equal(one('const mockUsers = [', 'src/__mocks__/api.ts'), null);
  assert.equal(one('const mockUsers = [', 'src/api.test.ts'), null);
  assert.equal(one('const mockingbird = 1;', 'src/a.ts'), null);
  assert.equal(one('const MOCK_PATH = /mocks/;', 'src/a.ts'), null);
  assert.equal(one('const mockUsers: User[] = [', 'src/api.ts'), 'mock-data');
});

test('debugger statements and TODO comments', () => {
  assert.equal(one('  debugger;', 'src/a.js'), 'debugger');
  assert.equal(one('    breakpoint()', 'a.py'), 'debugger');
  assert.equal(one('import pdb; pdb.set_trace()', 'a.py'), 'debugger');
  assert.equal(one('// TODO: tidy this', 'src/a.js'), 'todo');
  assert.equal(one('# FIXME', 'a.py'), 'todo');
  assert.equal(one('const todoList = [];', 'src/a.js'), null);
});

test('one finding per line, the most severe', () => {
  const { findings } = scanText('// TODO: implement this', 'src/a.js');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, 'placeholder');
  assert.equal(findings[0].severity, 'high');
});

test('findings carry 1-based line numbers and trimmed text', () => {
  const { findings } = scanText('a();\r\n\r\n  it.only("x", () => {})\r\n', 'a.test.js');
  assert.equal(findings.length, 1);
  assert.equal(findings[0].line, 3);
  assert.equal(findings[0].text, 'it.only("x", () => {})');
});

test('cutcorners-ignore on the line or the line above', () => {
  const same = scanText('it.only("x") // cutcorners-ignore', 'a.test.js');
  assert.equal(same.findings.length, 0);
  assert.equal(same.ignored, 1);
  const above = scanText('// cutcorners-ignore: demo\nit.only("x")', 'a.test.js');
  assert.equal(above.findings.length, 0);
  assert.equal(above.ignored, 1);
});

test('cutcorners-ignore-file in the first lines skips the file', () => {
  const result = scanText('// cutcorners-ignore-file\nit.only("x")', 'a.test.js');
  assert.equal(result.findings.length, 0);
  assert.equal(result.skipped, true);
});

test('unsupported file types produce nothing', () => {
  assert.equal(scanText('// In a real app', 'README.md').findings.length, 0);
});

test('test file detection', () => {
  for (const p of [
    'src/a.test.ts',
    'src/a.spec.js',
    'test/a.js',
    'tests/a.py',
    'pkg/__tests__/a.js',
    'a_test.go',
    'test_a.py',
    'a_test.py',
    'src/test/java/ATest.java',
    'CartTests.cs',
    'spec/cart_spec.rb',
  ]) {
    assert.ok(isTestFile(p), p);
  }
  for (const p of ['src/a.ts', 'src/latest.js', 'src/contest.py', 'testing/a.go']) {
    assert.ok(!isTestFile(p), p);
  }
});
