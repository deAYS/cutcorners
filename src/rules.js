// cutcorners-ignore-file: this file is the list of patterns it looks for.

const any = (regexps, text) => regexps.some((re) => re.test(text));

const PLACEHOLDER = [
  /\bin a real(?:[- ]world)? (?:implementation|app|application|scenario|system|project|environment|setting|codebase|product|world)\b/i,
  /\bin (?:a )?production,? (?:you|we|this|it) (?:would|should|'d)\b/i,
  /\bthis is (?:just )?(?:a|an) (?:simplified|placeholder|stub|mock|dummy|fake|temporary) (?:implementation|approach|solution)\b/i,
  /\b(?:simplified|placeholder|stub|stubbed|dummy|fake|temporary) implementation\b/i,
  /\bplaceholder (?:logic|code|data|until)\b/i,
  /\breplace (?:this |it )?with (?:the |a |an |your )?(?:actual|real|proper)\b/i,
  /\bfor now,? (?:we(?:'ll| will)? |i(?:'ll| will)? |let's )?(?:just )?(?:return|hardcode|hard-code|mock|fake|skip|ignore|assume|pretend|simulate|stub)\b/i,
  /\b(?:would|should) (?:normally|typically|usually|actually) (?:call|fetch|query|send|use|connect|validate|check|verify|save|store|persist|hit|load|charge)\b/i,
  // "Not implemented yet", "TODO: not implemented", but not "not implemented by Safari".
  /^\W*(?:(?:todo|fixme)\W*)?not (?:yet )?implemented\b(?!\s+(?:by|in|on|for|natively)\b)/i,
  /\bimplement (?:this|me|later)\b/i,
  /\btodo\b\W{0,3}implement\b/i,
  /\b(?:hardcoded|hard-coded) (?:for now|for (?:the )?demo|for testing|temporarily)\b/i,
  /\bleft as an exercise\b/i,
  /\b(?:your|real|actual) (?:logic|code|implementation|api call) (?:goes )?here\b/i,
];
// Normal wording in tests and mock servers, a tell anywhere else.
const PLACEHOLDER_OUTSIDE_TESTS = [
  /\b(?:mock|fake|dummy) (?:data|response|implementation|result|api)\b/i,
  /\bsimulat(?:e|es|ed|ing) (?:the |a |an |some )?(?:api|network|request|call|delay|response|payment|database|db|server|backend|upload|download|latency|login|auth)\b/i,
];

const NOT_DONE = '(?:not (?:yet )?implemented|todo|unimplemented|implement me)';
const STUB_ANY = [
  new RegExp(`\\bthrow\\s+new\\s+[\\w.\\\\]*(?:Error|Exception)\\s*\\(\\s*['"\`]${NOT_DONE}`, 'i'),
  new RegExp(`\\bpanic!?\\(\\s*["'\`]${NOT_DONE}`, 'i'),
  new RegExp(`\\bfatalError\\(\\s*"${NOT_DONE}`, 'i'),
  new RegExp(`\\braise\\s+NotImplementedError\\(\\s*["']${NOT_DONE}`, 'i'),
];
const STUB_BY_EXT = {
  rs: [/\b(?:todo|unimplemented)!\s*\(/],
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
// Each check gets { code, comment, raw, next, ext, isTest, isMock }, where
// `next` is the next non-blank line split the same way.
export const RULES = [
  {
    id: 'placeholder',
    severity: 'high',
    message: 'placeholder comment',
    example: '// In a real app, this would call the payment API',
    check: (c) =>
      c.comment !== '' &&
      (any(PLACEHOLDER, c.comment) ||
        (!c.isTest && !c.isMock && any(PLACEHOLDER_OUTSIDE_TESTS, c.comment))),
  },
  {
    id: 'stub',
    severity: 'high',
    message: 'stub body',
    example: "throw new Error('Not implemented')",
    check: (c) => any(STUB_ANY, c.code) || any(STUB_BY_EXT[c.ext] ?? [], c.code),
  },
  {
    id: 'focused-test',
    severity: 'high',
    message: 'focused test; the rest of the suite will not run',
    example: "it.only('adds an item', ...)",
    check: (c) => any(FOCUSED, c.code) || (c.isTest && any(FOCUSED_IN_TESTS, c.code)),
  },
  {
    id: 'fake-assert',
    severity: 'high',
    message: 'assertion that is always true',
    example: 'expect(true).toBe(true)',
    check: (c) => c.isTest && any(FAKE_ASSERT, c.code),
  },
  {
    id: 'skipped-test',
    severity: 'medium',
    message: 'skipped test',
    example: "it.skip('refunds', ...)",
    check: (c) =>
      any(SKIPPED, c.code) ||
      (c.isTest &&
        (any(SKIPPED_IN_TESTS, c.code) || (c.ext === 'rb' && any(SKIPPED_RUBY, c.code)))),
  },
  {
    id: 'empty-catch',
    severity: 'low',
    message: 'error swallowed',
    example: 'catch (e) {}',
    check: (c) =>
      any(EMPTY_CATCH, c.code) ||
      (any(OPENS_EMPTY_BLOCK, c.code) && /^\s*\}/.test(c.next.code)) ||
      (OPENS_PY_EXCEPT.test(c.code) && /^\s*(?:pass|\.\.\.)\s*$/.test(c.next.code)),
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
    message: 'raises NotImplementedError (fine for abstract methods)',
    example: 'raise NotImplementedError',
    check: (c) => /\braise\s+NotImplementedError\b/.test(c.code),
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
];

export const SEVERITIES = ['high', 'medium', 'low'];
