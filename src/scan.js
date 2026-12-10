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
  const empty = { findings: [], ignores: [], ignored: 0, skipped: false };
  const ext = extOf(path);
  const style = styleFor(ext);
  if (!style) return empty;

  const lines = text.split(/\r?\n/);
  if (lines.slice(0, 5).some((l) => l.includes(IGNORE_FILE))) return { ...empty, skipped: true };

  const parts = splitLines(lines, style);
  const next = nextNonBlank(parts);
  const ctx = { ext, isTest: isTestFile(path), isMock: isMockPath(path) };
  const findings = [];
  const ignores = [];

  for (let i = 0; i < lines.length; i++) {
    ctx.code = parts[i].code;
    ctx.bare = parts[i].bare;
    ctx.comment = parts[i].comment;
    ctx.raw = lines[i];
    ctx.next = next[i];
    const rule = RULES.find((r) => r.check(ctx));
    if (!rule) continue;
    const finding = {
      line: i + 1,
      rule: rule.id,
      severity: rule.severity,
      message: rule.message,
      text: lines[i].trim().slice(0, MAX_TEXT),
    };
    const ignored = lines[i].includes(IGNORE) || (i > 0 && lines[i - 1].includes(IGNORE));
    (ignored ? ignores : findings).push(finding);
  }
  return { findings, ignores, ignored: ignores.length, skipped: false };
}

// For each line, the next line that has code or comment text (one pass, from the end).
function nextNonBlank(parts) {
  const next = new Array(parts.length);
  let after = { code: '', bare: '', comment: '' };
  for (let i = parts.length - 1; i >= 0; i--) {
    next[i] = after;
    if (parts[i].code.trim() !== '' || parts[i].comment.trim() !== '') after = parts[i];
  }
  return next;
}
