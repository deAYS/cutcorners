import { splitLines, styleFor } from './comments.js';
import { extOf } from './paths.js';

// Parses `git diff --unified=0` output into one entry per file:
// { path, oldPath, status: A|M|D|R, binary, added: Set of new line numbers,
//   removed: [{ line, text }] } where `line` is where the removal sits in the new file.
export function parseDiff(text) {
  const entries = [];
  let cur = null;
  let inHunk = false;
  let newLine = 0;
  let removedAt = 0;

  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) {
      cur = {
        path: null,
        oldPath: null,
        status: 'M',
        binary: false,
        added: new Set(),
        removed: [],
      };
      cur.header = line.slice('diff --git '.length);
      entries.push(cur);
      inHunk = false;
      continue;
    }
    if (!cur) continue;

    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (hunk) {
      newLine = Number(hunk[1]);
      removedAt = hunk[2] === '0' ? newLine + 1 : newLine;
      inHunk = true;
      continue;
    }
    if (inHunk) {
      if (line.startsWith('+')) cur.added.add(newLine++);
      else if (line.startsWith('-')) cur.removed.push({ line: removedAt, text: line.slice(1) });
      else if (line.startsWith(' ')) newLine++;
      continue;
    }

    if (line.startsWith('new file mode')) cur.status = 'A';
    else if (line.startsWith('deleted file mode')) cur.status = 'D';
    else if (line.startsWith('rename from ')) {
      cur.status = 'R';
      cur.oldPath = unquote(line.slice('rename from '.length));
    } else if (line.startsWith('rename to ')) cur.path = unquote(line.slice('rename to '.length));
    else if (line.startsWith('--- ')) cur.minusPath = stripPrefix(line.slice(4));
    else if (line.startsWith('+++ ')) cur.path = stripPrefix(line.slice(4)) ?? cur.path;
    else if (line.startsWith('Binary files ')) cur.binary = true;
  }

  for (const e of entries) {
    e.path ??= e.minusPath ?? headerPath(e.header);
    delete e.minusPath;
    delete e.header;
  }
  return entries;
}

function stripPrefix(raw) {
  const p = unquote(raw.replace(/\t$/, ''));
  return p === '/dev/null' ? null : p.slice(2);
}

// "a/x b/x" with identical halves, used when a file has no ---/+++ lines.
function headerPath(header) {
  if (header.startsWith('"')) {
    const end = header.indexOf('" ');
    return unquote(header.slice(0, end + 1)).slice(2);
  }
  const half = (header.length - 1) / 2;
  return header.slice(2, half);
}

const ESCAPES = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '"': 34, '\\': 92 };

// Git C-quotes paths with special characters: "a/x\"y" or octal UTF-8 bytes.
function unquote(s) {
  if (!s.startsWith('"') || !s.endsWith('"')) return s;
  const bytes = [];
  for (let i = 1; i < s.length - 1; i++) {
    if (s[i] !== '\\') {
      bytes.push(...Buffer.from(s[i]));
      continue;
    }
    const next = s[++i];
    if (/[0-7]/.test(next)) {
      bytes.push(Number.parseInt(s.slice(i, i + 3), 8));
      i += 2;
    } else {
      bytes.push(ESCAPES[next] ?? next.charCodeAt(0));
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

const ASSERTION =
  /\b(?:expect|assert\w*|XCTAssert\w*|t\.(?:Error|Errorf|Fatal|Fatalf)|require\.\w+|Assert\.\w+)\s*[(!]|\.should\b|\bassert\s/;

// Checks that only say "something came back": they do not replace a removed
// assertion that compared a value.
const WEAK_ASSERTION =
  /\.(?:toBeDefined|toBeTruthy|not\.toBeNull|not\.toBeUndefined)\(\s*\)|\bassert(?:IsNotNone|NotNull)\(|\bassert\.ok\(\s*[\w.]+\s*\)|^\s*assert\s+[\w.]+(?:\s+is\s+not\s+None)?\s*$/;

function codeOf(line, path) {
  const style = styleFor(extOf(path));
  return style ? splitLines([line], style)[0].bare : null;
}

export function isAssertion(line, path) {
  const code = codeOf(line, path);
  return code !== null && ASSERTION.test(code);
}

export function isWeakAssertion(line, path) {
  const code = codeOf(line, path);
  return code !== null && WEAK_ASSERTION.test(code);
}
