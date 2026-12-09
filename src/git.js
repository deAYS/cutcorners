import { execFileSync } from 'node:child_process';

export class GitError extends Error {}

const MAX_BUFFER = 256 * 1024 * 1024;

export function git(cwd, args, { input } = {}) {
  try {
    return execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
      cwd,
      input,
      encoding: 'utf8',
      maxBuffer: MAX_BUFFER,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
  } catch (err) {
    if (err.code === 'ENOENT') throw new GitError('git is not installed or not on PATH');
    const detail = String(err.stderr || err.message)
      .trim()
      .split(/\r?\n/)[0];
    throw new GitError(`git ${args[0]} failed: ${detail}`);
  }
}

// Returns { root, prefix } or null when cwd is not inside a work tree.
// prefix is cwd relative to the root, with a trailing slash, or ''.
export function repoInfo(cwd) {
  let out;
  try {
    out = git(cwd, ['rev-parse', '--show-toplevel', '--show-prefix']);
  } catch {
    return null;
  }
  const [root, prefix = ''] = out.split(/\r?\n/);
  return { root, prefix };
}

export function listTracked(cwd, paths) {
  const out = git(cwd, [
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    ...paths,
  ]);
  return [...new Set(out.split('\0').filter(Boolean))];
}

export function listUntracked(cwd, paths) {
  const out = git(cwd, ['ls-files', '-z', '--others', '--exclude-standard', '--', ...paths]);
  return out.split('\0').filter(Boolean);
}

export function headSha(cwd) {
  try {
    return git(cwd, ['rev-parse', '--verify', '-q', 'HEAD^{commit}']).trim();
  } catch {
    return null;
  }
}

export function emptyTreeSha(cwd) {
  return git(cwd, ['hash-object', '-t', 'tree', '--stdin'], { input: '' }).trim();
}

export function mergeBase(cwd, ref) {
  try {
    git(cwd, ['rev-parse', '--verify', '-q', `${ref}^{commit}`]);
  } catch {
    throw new GitError(
      `unknown ref '${ref}'. In CI, fetch it first (actions/checkout with fetch-depth: 0).`,
    );
  }
  try {
    return git(cwd, ['merge-base', ref, 'HEAD']).trim();
  } catch {
    throw new GitError(
      `no merge-base between '${ref}' and HEAD. The clone may be shallow; fetch more history (fetch-depth: 0).`,
    );
  }
}

export function diffText(cwd, { sha, staged, paths }) {
  const args = [
    'diff',
    '--no-color',
    '--no-ext-diff',
    '--no-textconv',
    '--unified=0',
    '-M',
    '--relative',
    '--src-prefix=a/',
    '--dst-prefix=b/',
    '--ignore-submodules',
  ];
  if (staged) args.push('--cached');
  args.push(sha, '--', ...paths);
  return git(cwd, args);
}

export function stagedContent(cwd, path) {
  return git(cwd, ['show', `:./${path}`]);
}
