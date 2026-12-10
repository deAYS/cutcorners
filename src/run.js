import { resolve } from 'node:path';
import { isAssertion, isWeakAssertion, parseDiff } from './diff.js';
import { makeFilter, readSource, walk } from './files.js';
import {
  diffText,
  emptyTreeSha,
  headSha,
  listTracked,
  listUntracked,
  mergeBase,
  stagedContent,
} from './git.js';
import { isTestFile, toPosix } from './paths.js';
import { DIFF_RULES } from './rules.js';
import { isSupported, scanText } from './scan.js';

const REMOVED_ASSERTS = DIFF_RULES.find((r) => r.id === 'removed-asserts');
const DELETED_TEST = DIFF_RULES.find((r) => r.id === 'deleted-test');
const ADDED_IGNORE = DIFF_RULES.find((r) => r.id === 'added-ignore');
const IGNORE_MARKER = 'cutcorners-ignore';
const IGNORE_FILE_NAME = '.cutcornersignore';

function filterFor(cwd, repo, excludes) {
  return makeFilter({
    root: repo ? repo.root : cwd,
    prefix: repo ? repo.prefix : '',
    excludes,
  });
}

export function runScan({ cwd, repo, paths, excludes }) {
  const keep = filterFor(cwd, repo, excludes);
  const files = repo ? listTracked(cwd, paths.map(toPosix)) : walk(cwd, paths);
  const result = { ...emptyResult('scan', null), gitRepo: Boolean(repo) };

  for (const file of files) {
    if (!isSupported(file) || !accept(keep(file), result)) continue;
    const text = readSource(resolve(cwd, file));
    if (text === null) continue;
    collect(result, file, scanText(text, file), () => true);
  }
  return sortFindings(result);
}

export function runDiff({ cwd, repo, paths, excludes, staged, base, strict }) {
  const keep = filterFor(cwd, repo, excludes);
  const head = headSha(cwd);
  let baseInfo;
  if (base) baseInfo = { ref: base, sha: mergeBase(cwd, base) };
  else baseInfo = { ref: head ? 'HEAD' : 'empty tree', sha: head ?? emptyTreeSha(cwd) };

  const specs = paths.map(toPosix);
  const entries = parseDiff(diffText(cwd, { sha: baseInfo.sha, staged, paths: specs }));
  if (!staged) {
    for (const path of listUntracked(cwd, specs)) {
      entries.push({ path, status: 'A', binary: false, added: 'all', removed: [] });
    }
  }

  const result = emptyResult(staged ? 'staged' : 'diff', baseInfo);
  const read = (file) => (staged ? stagedContent(cwd, file) : readSource(resolve(cwd, file)));
  // A test deleted along with the code it tests is a removed feature, not a dodge.
  const deletedSources = new Set(
    entries.filter((e) => e.status === 'D' && !isTestFile(e.path)).map((e) => stem(e.path)),
  );

  for (const entry of entries) {
    const file = entry.path;
    if (entry.binary || entry.status === 'D') {
      const isDeletedTest =
        entry.status === 'D' && isTestFile(file) && isSupported(file) && keep(file) === 'keep';
      if (isDeletedTest && !deletedSources.has(stem(file))) {
        result.findings.push(diffFinding(file, null, DELETED_TEST, DELETED_TEST.message, ''));
      }
      continue;
    }
    const isAdded = entry.added === 'all' ? () => true : (n) => entry.added.has(n);

    if (strict && file.split('/').pop() === IGNORE_FILE_NAME) {
      const text = read(file) ?? '';
      text.split(/\r?\n/).forEach((line, i) => {
        if (isAdded(i + 1) && line.trim() !== '' && !line.trim().startsWith('#')) {
          result.findings.push(addedIgnore(file, i + 1, line));
        }
      });
      continue;
    }
    if (!isSupported(file) || !accept(keep(file), result)) continue;
    const text = read(file);
    if (text === null) continue;

    const scanned = scanText(text, file);
    collect(result, file, scanned, isAdded);

    const lines = text.split(/\r?\n/);
    if (strict) {
      lines.forEach((line, i) => {
        if (isAdded(i + 1) && line.includes(IGNORE_MARKER)) {
          result.findings.push(addedIgnore(file, i + 1, line));
        }
      });
    }
    if (isTestFile(file) && entry.removed.length) {
      const finding = removedAsserts(file, entry, lines, scanned);
      if (finding) result.findings.push(finding);
    }
  }
  return sortFindings(result);
}

// Adds one file's scan to the result, keeping only lines that pass `isAdded`.
function collect(result, file, scanned, isAdded) {
  if (scanned.skipped) {
    result.skippedPaths.push(file);
    return;
  }
  result.filesScanned++;
  for (const f of scanned.findings) if (isAdded(f.line)) result.findings.push({ file, ...f });
  for (const f of scanned.ignores) if (isAdded(f.line)) result.ignores.push({ file, ...f });
}

// Flags a test file when the change removes more assertion lines than it adds.
// Always-true or weaker assertions (toBeDefined, is not None) added in the same
// change do not count as added.
function removedAsserts(file, entry, lines, scanned) {
  const removed = entry.removed.filter((r) => isAssertion(r.text, file));
  const alwaysTrue = new Set(
    scanned.findings.filter((f) => f.rule === 'fake-assert').map((f) => f.line),
  );
  const added = [...(entry.added === 'all' ? [] : entry.added)].filter((n) => {
    const line = lines[n - 1] ?? '';
    return !alwaysTrue.has(n) && isAssertion(line, file) && !isWeakAssertion(line, file);
  }).length;
  if (removed.length <= added) return null;
  const noun = removed.length === 1 ? 'line' : 'lines';
  const message = `${removed.length} assertion ${noun} removed, ${added} added`;
  return diffFinding(file, removed[0].line, REMOVED_ASSERTS, message, removed[0].text.trim());
}

// "tests/cart.spec.ts", "test_cart.py" and "src/cart.ts" all have the stem "cart".
function stem(path) {
  return path
    .split('/')
    .pop()
    .replace(/\.[^.]+$/, '')
    .replace(/[._-](?:test|spec)s?$|^test_|(?:Tests?|Spec)$/, '')
    .toLowerCase();
}

function addedIgnore(file, line, text) {
  return diffFinding(file, line, ADDED_IGNORE, ADDED_IGNORE.message, text.trim().slice(0, 160));
}

function emptyResult(mode, base) {
  return {
    mode,
    base,
    filesScanned: 0,
    excludedFiles: 0,
    findings: [],
    ignores: [],
    skippedPaths: [],
  };
}

function accept(verdict, result) {
  if (verdict === 'exclude') result.excludedFiles++;
  return verdict === 'keep';
}

function diffFinding(file, line, rule, message, text) {
  return { file, line, rule: rule.id, severity: rule.severity, message, text };
}

const byPosition = (a, b) =>
  a.file === b.file ? (a.line ?? 0) - (b.line ?? 0) : a.file < b.file ? -1 : 1;

function sortFindings(result) {
  result.findings.sort(byPosition);
  result.ignores.sort(byPosition);
  return result;
}
