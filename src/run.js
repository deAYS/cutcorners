import { resolve } from 'node:path';
import { isAssertion, parseDiff } from './diff.js';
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
    const scanned = scanText(text, file);
    if (scanned.skipped) {
      result.skippedFiles++;
      continue;
    }
    result.filesScanned++;
    result.ignored += scanned.ignored;
    for (const f of scanned.findings) result.findings.push({ file, ...f });
  }
  return sortFindings(result);
}

export function runDiff({ cwd, repo, paths, excludes, staged, base }) {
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

  for (const entry of entries) {
    const file = entry.path;
    if (entry.binary || !isSupported(file) || !accept(keep(file), result)) continue;
    if (entry.status === 'D') {
      if (isTestFile(file)) {
        result.findings.push(diffFinding(file, null, DELETED_TEST, DELETED_TEST.message, ''));
      }
      continue;
    }
    const text = staged ? stagedContent(cwd, file) : readSource(resolve(cwd, file));
    if (text === null) continue;

    const isAdded = entry.added === 'all' ? () => true : (n) => entry.added.has(n);
    const scanned = scanText(text, file);
    if (scanned.skipped) result.skippedFiles++;
    else result.filesScanned++;
    result.ignored += scanned.ignoredLines.filter(isAdded).length;
    for (const f of scanned.findings) if (isAdded(f.line)) result.findings.push({ file, ...f });

    if (isTestFile(file) && entry.removed.length) {
      const removed = entry.removed.filter((r) => isAssertion(r.text, file));
      const lines = text.split(/\r?\n/);
      const alwaysTrue = new Set(
        scanned.findings.filter((f) => f.rule === 'fake-assert').map((f) => f.line),
      );
      const added = [...(entry.added === 'all' ? [] : entry.added)].filter(
        (n) => !alwaysTrue.has(n) && isAssertion(lines[n - 1] ?? '', file),
      ).length;
      if (removed.length > added) {
        const noun = removed.length === 1 ? 'line' : 'lines';
        const message = `${removed.length} assertion ${noun} removed, ${added} added`;
        result.findings.push(
          diffFinding(file, removed[0].line, REMOVED_ASSERTS, message, removed[0].text.trim()),
        );
      }
    }
  }
  return sortFindings(result);
}

function emptyResult(mode, base) {
  return {
    mode,
    base,
    filesScanned: 0,
    skippedFiles: 0,
    excludedFiles: 0,
    findings: [],
    ignored: 0,
  };
}

function accept(verdict, result) {
  if (verdict === 'exclude') result.excludedFiles++;
  return verdict === 'keep';
}

function diffFinding(file, line, rule, message, text) {
  return { file, line, rule: rule.id, severity: rule.severity, message, text };
}

function sortFindings(result) {
  result.findings.sort((a, b) =>
    a.file === b.file ? (a.line ?? 0) - (b.line ?? 0) : a.file < b.file ? -1 : 1,
  );
  return result;
}
