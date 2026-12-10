import { DIFF_RULES, RULES } from './rules.js';

const ANSI = {
  high: '\x1b[31m',
  medium: '\x1b[33m',
  low: '\x1b[2m',
  file: '\x1b[1m',
  reset: '\x1b[0m',
};
const DIFF_IDS = new Set(DIFF_RULES.map((r) => r.id));

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function formatHuman(result, { color }) {
  const paint = (kind, s) => (color ? `${ANSI[kind]}${s}${ANSI.reset}` : s);
  const out = [];
  let lastFile = null;
  for (const f of result.findings) {
    if (f.file !== lastFile) {
      if (lastFile !== null) out.push('');
      out.push(paint('file', f.file));
      lastFile = f.file;
    }
    const line = f.line === null ? '-' : String(f.line);
    const detail = DIFF_IDS.has(f.rule) ? f.message : f.text;
    out.push(
      `  ${line.padStart(5)}  ${paint(f.severity, f.severity.padEnd(6))}  ${f.rule.padEnd(15)}  ${detail}`,
    );
  }
  if (out.length) out.push('');
  if (result.ignores.length) {
    out.push('Ignored with cutcorners-ignore:');
    for (const f of result.ignores) out.push(`  ${f.file}:${f.line}  ${f.rule}  ${f.text}`);
    out.push('');
  }
  if (result.skippedPaths.length) {
    out.push('Skipped with cutcorners-ignore-file:');
    for (const p of result.skippedPaths) out.push(`  ${p}`);
    out.push('');
  }
  out.push(summary(result));
  return `${out.join('\n')}\n`;
}

function summary(r) {
  const n = r.findings.length;
  const scope =
    r.mode === 'scan'
      ? `Scanned ${plural(r.filesScanned, 'file')}.`
      : `Checked ${plural(r.filesScanned, 'changed file')} against ${baseLabel(r)}.`;
  const lines = [];
  if (n === 0) {
    lines.push(`No findings. ${scope}`);
  } else {
    const files = new Set(r.findings.map((f) => f.file)).size;
    const counts = Object.entries(r.counts)
      .filter(([, c]) => c > 0)
      .map(([sev, c]) => `${c} ${sev}`)
      .join(', ');
    lines.push(`${plural(n, 'finding')} in ${plural(files, 'file')} (${counts}). ${scope}`);
  }
  if (r.ignored) lines.push(`${r.ignored} ignored with cutcorners-ignore.`);
  if (r.skippedFiles) {
    lines.push(`${plural(r.skippedFiles, 'file')} skipped by cutcorners-ignore-file.`);
  }
  if (r.excludedFiles) {
    lines.push(`${plural(r.excludedFiles, 'file')} excluded by .cutcornersignore or --exclude.`);
  }
  if (r.mode === 'scan' && !r.gitRepo) {
    lines.push('This is not a git repository, so .gitignore was not applied.');
  }
  if (r.mode === 'diff' && r.base.ref === 'HEAD' && r.filesScanned === 0) {
    lines.push(
      'Nothing changed since HEAD. If the work is already committed, run with --base <branch> to check the whole branch.',
    );
  }
  if (r.hidden) {
    const kind = r.level === 'high' ? 'medium/low' : 'low';
    lines.push(`${plural(r.hidden, `${kind} finding`)} hidden; use --level low to see them.`);
  }
  if (n === 0) lines.push('This only catches known patterns. It does not prove the code works.');
  return lines.join('\n');
}

function baseLabel(r) {
  if (r.mode === 'staged') return 'HEAD (staged changes only)';
  if (r.base.ref === 'HEAD' || r.base.ref === 'empty tree') return r.base.ref;
  return `${r.base.ref} (merge-base ${r.base.sha.slice(0, 7)})`;
}

export function formatJson(r, version) {
  const doc = {
    schemaVersion: 1,
    tool: { name: 'cutcorners', version },
    mode: r.mode,
    base: r.base,
    level: r.level,
    filesScanned: r.filesScanned,
    skippedFiles: r.skippedFiles,
    excludedFiles: r.excludedFiles,
    counts: r.counts,
    ignored: r.ignored,
    hidden: r.hidden,
    findings: r.findings,
    ignores: r.ignores,
    skippedPaths: r.skippedPaths,
  };
  return `${JSON.stringify(doc, null, 2)}\n`;
}

export function formatRules() {
  const row = (r, note) =>
    `  ${r.id.padEnd(16)} ${r.severity.padEnd(7)} ${r.message}${note}\n${' '.repeat(27)}e.g. ${r.example}`;
  return [
    'Rules (one finding per line, the most severe wins):',
    '',
    ...RULES.map((r) => row(r, '')),
    ...DIFF_RULES.map((r) => row(r, ' (diff modes only)')),
    '',
    'Default level is medium: low rules run only with --level low.',
    '',
  ].join('\n');
}
