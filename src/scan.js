import { splitLines, styleFor } from './comments.js';
import { extOf, isMockPath, isTestFile } from './paths.js';
import { RULES } from './rules.js';

const IGNORE = 'cutcorners-ignore';
const IGNORE_FILE = 'cutcorners-ignore-file';
const MAX_TEXT = 160;

export function isSupported(path) {
  return styleFor(extOf(path)) !== null;
}

export function scanText(text, path) {
  const empty = { findings: [], ignored: 0, ignoredLines: [], skipped: false };
  const ext = extOf(path);
  const style = styleFor(ext);
  if (!style) return empty;

  const lines = text.split(/\r?\n/);
  if (lines.slice(0, 5).some((l) => l.includes(IGNORE_FILE))) return { ...empty, skipped: true };

  const parts = splitLines(lines, style);
  const file = { ext, isTest: isTestFile(path), isMock: isMockPath(path) };
  const findings = [];
  const ignoredLines = [];

  for (let i = 0; i < lines.length; i++) {
    const ctx = { ...file, ...parts[i], raw: lines[i], next: nextNonBlank(parts, i) };
    const rule = RULES.find((r) => r.check(ctx));
    if (!rule) continue;
    if (lines[i].includes(IGNORE) || (i > 0 && lines[i - 1].includes(IGNORE))) {
      ignoredLines.push(i + 1);
      continue;
    }
    findings.push({
      line: i + 1,
      rule: rule.id,
      severity: rule.severity,
      message: rule.message,
      text: lines[i].trim().slice(0, MAX_TEXT),
    });
  }
  return { findings, ignored: ignoredLines.length, ignoredLines, skipped: false };
}

function nextNonBlank(parts, i) {
  for (let j = i + 1; j < parts.length; j++) {
    if (parts[j].code.trim() !== '' || parts[j].comment.trim() !== '') return parts[j];
  }
  return { code: '', comment: '' };
}
