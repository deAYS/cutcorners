// cutcorners-ignore-file: this file is the list of patterns it looks for.

const any = (regexps, text) => regexps.some((re) => re.test(text));

// Patterns built on LEAD only match when the phrase opens the comment, so
// "TODO: implement this" matches and "Subclasses must implement this" does not.
const LEAD = String.raw`^\W*(?:(?:todo|fixme)\b\W*)?`;
const lead = (body) => new RegExp(LEAD + body, 'i');

const PLACEHOLDER = [
  /\bin a real(?:[- ]world)? (?:implementation|app|application|scenario|system|project|environment|setting|codebase|product|world)\b/i,
  /\bin (?:a )?production,? (?:you|we|this|it) (?:would|should|'d)\b/i,
  /\b(?:simplified|placeholder|dummy|fake|temporary) implementation\b/i,
  /\breplace (?:this |it )?with (?:the |a |an |your )?(?:actual|real|proper)\b/i,
  /\bfor now,? (?:we(?:'ll| will)? |i(?:'ll| will)? |let's )?(?:just )?(?:return|hardcode|hard-code|mock|fake|skip|ignore|assume|pretend|simulate|stub)\b/i,
  /\b(?:would|should) (?:normally|typically|usually|actually) (?:call|fetch|query|send|use|connect|validate|check|verify|save|store|persist|hit|load|charge)\b/i,
  /\bnot yet implemented\b|\bnot implemented yet\b/i,
  /^\W*(?:todo|fixme)\b\W*not implemented\b/i,
  lead(String.raw`implement (?:this|me|later)\b`),
  /\bimplement me\b/i,
  /\btodo\b\W{0,3}implement\b/i,
  /\b(?:hardcoded|hard-coded) (?:for now|for (?:the )?demo|for testing|temporarily)\b/i,
  /\bleft as an exercise\b/i,
  /\b(?:your|real|actual) (?:logic|code|implementation|api call) (?:goes )?here\b/i,
];
// Normal wording in tests and mock servers, a tell anywhere else.
const PLACEHOLDER_OUTSIDE_TESTS = [
  lead(String.raw`(?:mock|fake|dummy) (?:data|response|result)s?\b`),
  /\b(?:return(?:s|ing)?|use|using|with) (?:some )?(?:mock|fake|dummy) (?:data|response|result)s?\b/i,
  lead(
    String.raw`simulat(?:e|ing) (?:the |a |an |some )?(?:api|network|request|call|delay|response|payment|database|db|server|backend|upload|download|latency|login|auth)\b`,
  ),
];
// "pass  # not implemented" or "return null; // not implemented"
const TRIVIAL_BODY =
  /^\s*(?:pass|\.\.\.|return(?:\s+(?:null|None|nil|undefined|false|0|\[\]|\{\}|""|''))?\s*;?)\s*$/;
const NOT_IMPLEMENTED_NOTE = /^\W*not implemented\W*$/i;

const NOT_DONE = '(?:not (?:yet )?implemented|todo|unimplemented|implement me)';
const STUB_ANY = [
  new RegExp(`\\bthrow\\s+new\\s+[\\w.\\\\]*(?:Error|Exception)\\s*\\(\\s*['"\`]${NOT_DONE}`, 'i'),
  new RegExp(`\\bpanic!?\\(\\s*["'\`]${NOT_DONE}`, 'i'),
  new RegExp(`\\bfatalError\\(\\s*"${NOT_DONE}`, 'i'),
  new RegExp(`\\braise\\s+NotImplementedError\\(\\s*["']${NOT_DONE}`, 'i'),
];
const STUB_BY_EXT = {
  rs: [/\btodo!\s*\(/],
  kt: [/\bTODO\s*\(/],
  kts: [/\bTODO\s*\(/],
  cs: [/\bnew\s+NotImplementedException\b/],
};

const FOCUSED = [/\b(?:describe|it|test|context|suite)\.only(?:\.each)?\s*[(`]/];
const FOCUSED_IN_TESTS = [/^\s*(?:fit|fdescribe|fcontext)\s*\(/];

const SKIPPED = [/\b(?:describe|it|test|context|suite)\.(?:skip|todo|fixme)(?:\.each)?\s*[(`]/];
const SKIPPED_IN_TESTS = [
  /^\s*(?:xit|xdescribe|xtest|xcontext)(?:\s|\()/,
  /@pytest\.mark\.skip\b/,
  /\bpytest\.skip\(/,
  /@unittest\.skip\b/,
  /\bt\.Skip(?:Now|f)?\(/,
  /#\[ignore\b/,
  /@(?:Disabled|Ignore)\b/,
  /\bSkip\s*=\s*"/,
  /\[Ignore\b/,
];
const SKIPPED_RUBY = [/^\s*(?:skip|pending)(?:\s+['"]|\s*\(|\s*$)/];
// `skip "reason" if windows?` is a conditional skip, like skipIf in JS.
const RUBY_CONDITION = /\s(?:if|unless)\s/;

const FAKE_ASSERT = [
  /\bexpect\(\s*(?:true|1|!0)\s*\)\s*\.(?:toBe|toEqual|toStrictEqual)\(\s*(?:true|1)\s*\)/,
  /\bexpect\(\s*true\s*\)\s*\.(?:toBeTruthy|toBeDefined)\(\s*\)/,
  /\bexpect\(\s*true\s*\)\.to\.(?:be\.)?(?:true|ok)\b/,
  /\bassert\s+True\s*(?:$|#|,)/,
  /\bassert\s+1\s*==\s*1\b/,
  /\bself\.assertTrue\(\s*True\s*\)/,
  /\bself\.assertEquals?\(\s*(1|True)\s*,\s*\1\s*\)/,
  /\bassert(?:True)?\(\s*true\s*\)/,
  /\bassert\.(?:ok|equal|strictEqual)\(\s*true\s*(?:,\s*true\s*)?\)/,
  /\bassert(?:Equals)?\(\s*(true|1)\s*,\s*\1\s*\)/,
  /\bassert(?:_eq)?!\(\s*true\s*(?:,\s*true\s*)?\)/,
  /\bAssert\.(?:True|IsTrue)\(\s*true\s*\)/,
  /\bXCTAssert(?:True)?\(\s*true\s*\)/,
];

const EMPTY_CATCH = [
  /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/,
  /\.catch\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*\{\s*\}\s*\)/,
  /^\s*except\b[^:]*:\s*(?:pass|\.\.\.)\s*$/,
  /\bif\s+err\s*!=\s*nil\s*\{\s*\}/,
  /\brescue\s+nil\b/,
];
const OPENS_EMPTY_BLOCK = [/\bcatch\s*(?:\([^)]*\))?\s*\{\s*$/, /\bif\s+err\s*!=\s*nil\s*\{\s*$/];
const OPENS_PY_EXCEPT = /^\s*except\b[^:]*:\s*$/;

const SILENCED = [
  /@ts-(?:ignore|nocheck)\b/,
  /\beslint-disable(?:-next-line|-line)?\s*$/,
  /^\s*type:\s*ignore\s*$/,
  /^\s*noqa\s*$/,
  /^\s*nolint\s*$/,
];

// A mock-named variable or key assigned a literal: an array, object or string.
const MOCK_CODE = [
  /\b(?:mock|fake|dummy)[A-Z_]\w*(?:\s*:[^=]*?)?\s*[:=]\s*[[{'"`]/,
  /\b(?:MOCK|FAKE|DUMMY)_[A-Z0-9_]+(?:\s*:[^=]*?)?\s*[:=]\s*[[{'"`]/,
];
const MOCK_TEXT = [/\blorem ipsum\b/i, /\b(?:John|Jane) Doe\b/];

const JS_EXTS = new Set([
  'js',
  'jsx',
  'ts',
  'tsx',
  'mjs',
  'cjs',
  'mts',
  'cts',
  'vue',
  'svelte',
  'astro',
]);
const DEBUGGER_JS = /^\s*debugger\s*;?\s*$/;
const DEBUGGER_OTHER = [
  /\bi?pdb\.set_trace\(\)/,
  /^\s*breakpoint\(\)\s*$/,
  /\bbinding\.(?:pry|irb)\b/,
];

const TODO = /\b(?:TODO|FIXME|XXX|HACK)\b/;

// Ordered by severity. A line reports only the first rule that matches.
// Each check gets { code, bare, comment, raw, next, ext, isTest, isMock }, where
// `bare` is code without string contents and `next` is the next non-blank line
// split the same way.
export const RULES = [
  {
    id: 'placeholder',
    severity: 'high',
    message: 'placeholder comment',
    example: '// In a real app, this would call the payment API',
    check: (c) =>
      c.comment !== '' &&
      (any(PLACEHOLDER, c.comment) ||
        (TRIVIAL_BODY.test(c.code) && NOT_IMPLEMENTED_NOTE.test(c.comment)) ||
        (!c.isTest && !c.isMock && any(PLACEHOLDER_OUTSIDE_TESTS, c.comment))),
  },
  {
    id: 'stub',
    severity: 'high',
    message: 'stub body',
    example: "throw new Error('Not implemented')",
    // Test doubles that throw "not implemented" are normal, so tests and mocks are skipped.
    check: (c) =>
      !c.isTest && !c.isMock && (any(STUB_ANY, c.code) || any(STUB_BY_EXT[c.ext] ?? [], c.code)),
  },
  {
    id: 'focused-test',
    severity: 'high',
    message: 'focused test; the rest of the suite will not run',
    example: "it.only('adds an item', ...)",
    check: (c) => any(FOCUSED, c.bare) || (c.isTest && any(FOCUSED_IN_TESTS, c.bare)),
  },
  {
    id: 'fake-assert',
    severity: 'high',
    message: 'assertion that is always true',
    example: 'expect(true).toBe(true)',
    check: (c) => c.isTest && any(FAKE_ASSERT, c.bare),
  },
  {
    id: 'skipped-test',
    severity: 'medium',
    message: 'skipped test',
    example: "it.skip('refunds', ...)",
    check: (c) =>
      any(SKIPPED, c.bare) ||
      (c.isTest &&
        (any(SKIPPED_IN_TESTS, c.bare) ||
          (c.ext === 'rb' && any(SKIPPED_RUBY, c.bare) && !RUBY_CONDITION.test(c.bare)))),
  },
  {
    id: 'empty-catch',
    severity: 'low',
    message: 'error swallowed',
    example: 'catch (e) {}',
    check: (c) =>
      any(EMPTY_CATCH, c.bare) ||
      (any(OPENS_EMPTY_BLOCK, c.bare) && /^\s*\}/.test(c.next.bare)) ||
      (OPENS_PY_EXCEPT.test(c.bare) && /^\s*(?:pass|\.\.\.)\s*$/.test(c.next.bare)),
  },
  {
    id: 'silenced-check',
    severity: 'low',
    message: 'type or lint check silenced with no rule named',
    example: '// @ts-ignore',
    check: (c) => c.comment !== '' && any(SILENCED, c.comment),
  },
  {
    id: 'not-implemented',
    severity: 'low',
    message: 'marked unsupported or abstract (often fine)',
    example: 'raise NotImplementedError, unimplemented!()',
    check: (c) =>
      /\braise\s+NotImplementedError\b/.test(c.code) ||
      (c.ext === 'rs' && /\bunimplemented!\s*\(/.test(c.code)),
  },
  {
    id: 'mock-data',
    severity: 'low',
    message: 'mock or sample data outside tests',
    example: 'const mockUsers = [...]',
    check: (c) => !c.isTest && !c.isMock && (any(MOCK_CODE, c.code) || any(MOCK_TEXT, c.raw)),
  },
  {
    id: 'debugger',
    severity: 'low',
    message: 'debugger left in',
    example: 'debugger;',
    check: (c) => (JS_EXTS.has(c.ext) && DEBUGGER_JS.test(c.code)) || any(DEBUGGER_OTHER, c.code),
  },
  {
    id: 'todo',
    severity: 'low',
    message: 'TODO comment',
    example: '// TODO: handle retries',
    check: (c) => TODO.test(c.comment),
  },
];

// Checked in --diff, --base and --staged modes only, from the removed side of the diff.
export const DIFF_RULES = [
  {
    id: 'removed-asserts',
    severity: 'high',
    message: 'more assertion lines removed from a test file than added',
    example: 'a change that deletes three expect(...) lines and adds one',
  },
  {
    id: 'deleted-test',
    severity: 'high',
    message: 'test file deleted',
    example: 'git rm src/cart.test.ts',
  },
  {
    id: 'added-ignore',
    severity: 'high',
    message: 'ignore added in this change (--strict)',
    example: '// cutcorners-ignore, or a new line in .cutcornersignore',
  },
];

export const SEVERITIES = ['high', 'medium', 'low'];
