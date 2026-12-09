import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { makeMatcher } from './glob.js';
import { toPosix } from './paths.js';

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'bower_components',
  'vendor',
  'dist',
  'build',
  'out',
  'target',
  'obj',
  'coverage',
  '.venv',
  'venv',
  '__pycache__',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.turbo',
  '.cache',
  '.gradle',
  'Pods',
]);
const SKIP_FILE = /\.min\.[^/.]+$|\.bundle\.js$/;
const MAX_BYTES = 1024 * 1024;

export function walk(cwd, paths) {
  const found = [];
  const visit = (abs) => {
    let st;
    try {
      st = statSync(abs);
    } catch {
      return;
    }
    if (st.isFile()) {
      found.push(toPosix(relative(cwd, abs)));
      return;
    }
    if (!st.isDirectory()) return;
    for (const entry of readdirSync(abs, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
      visit(join(abs, entry.name));
    }
  };
  for (const p of paths.length ? paths : ['.']) visit(resolve(cwd, p));
  return found;
}

// Builds a classifier for cwd-relative paths: 'keep', 'skip' (build output,
// dependencies, minified files) or 'exclude' (matched a user pattern).
// .cutcornersignore lives at the root (repo root or cwd) and its patterns are
// relative to that root.
export function makeFilter({ root, prefix, excludes }) {
  const ignoreFile = join(root, '.cutcornersignore');
  const filePatterns = existsSync(ignoreFile)
    ? readFileSync(ignoreFile, 'utf8').split(/\r?\n/)
    : [];
  const fromFile = makeMatcher(filePatterns);
  const fromCli = makeMatcher(excludes);
  return (rel) => {
    if (rel.split('/').some((seg) => SKIP_DIRS.has(seg)) || SKIP_FILE.test(rel)) return 'skip';
    if (fromCli(rel) || fromFile(prefix + rel)) return 'exclude';
    return 'keep';
  };
}

// Returns the file as text, or null for directories, big files and binaries.
export function readSource(abs) {
  let st;
  try {
    st = statSync(abs);
  } catch {
    return null;
  }
  if (!st.isFile() || st.size > MAX_BYTES) return null;
  const buf = readFileSync(abs);
  if (buf.subarray(0, 8000).includes(0)) return null;
  return buf.toString('utf8');
}
