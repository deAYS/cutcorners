// Gitignore-like globs: a pattern without a slash matches a name at any depth,
// a pattern with a slash is anchored to the root, and a match on a directory
// covers everything below it.
function globToRegExp(pattern) {
  let p = pattern.trim().replace(/\\/g, '/');
  let anchored = p.startsWith('/');
  p = p.replace(/^\/+/, '').replace(/\/+$/, '');
  if (p.includes('/')) anchored = true;

  let body = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*' && p[i + 1] === '*') {
      if (p[i + 2] === '/') {
        body += '(?:.*/)?';
        i += 2;
      } else {
        body += '.*';
        i += 1;
      }
    } else if (c === '*') {
      body += '[^/]*';
    } else if (c === '?') {
      body += '[^/]';
    } else {
      body += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`${anchored ? '^' : '^(?:.*/)?'}${body}(?:/.*)?$`);
}

export function makeMatcher(patterns) {
  const regexps = patterns
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith('#'))
    .map(globToRegExp);
  return (path) => regexps.some((re) => re.test(path));
}

export function matchesAny(path, patterns) {
  return makeMatcher(patterns)(path);
}
