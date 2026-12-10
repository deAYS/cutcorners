const STYLES = {
  slash: { line: ['//'], block: [['/*', '*/']] },
  rust: { line: ['//'], block: [['/*', '*/']], lifetimes: true },
  hash: { line: ['#'], block: [] },
  python: { line: ['#'], block: [], triple: true },
  dash: { line: ['--'], block: [] },
  lua: { line: ['--'], block: [['--[[', ']]']] },
  php: { line: ['//', '#'], block: [['/*', '*/']] },
  web: {
    line: ['//'],
    block: [
      ['/*', '*/'],
      ['<!--', '-->'],
    ],
  },
};

const EXTENSIONS = {
  slash:
    'js jsx ts tsx mjs cjs mts cts java kt kts scala go c h cc cpp cxx hpp hh cs swift dart groovy zig m mm',
  rust: 'rs',
  hash: 'rb sh bash zsh ps1 pl r ex exs jl nim cr',
  python: 'py pyi',
  dash: 'sql hs',
  lua: 'lua',
  php: 'php',
  web: 'vue svelte astro',
};

const STYLE_BY_EXT = new Map();
for (const [style, exts] of Object.entries(EXTENSIONS)) {
  for (const ext of exts.split(' ')) STYLE_BY_EXT.set(ext, STYLES[style]);
}

export function styleFor(ext) {
  return STYLE_BY_EXT.get(ext.toLowerCase()) ?? null;
}

const CHAR_LITERAL = /^'(?:\\.[^']*|[^\\'])'/;

// Splits each line into `code` and `comment` text. Strings stay in `code` so
// that comment markers inside them (URLs, "#") are not mistaken for comments.
// `bare` is `code` with the inside of every string removed, for rules that
// must not match code samples quoted in strings.
// A Python triple-quoted string that starts a line is a docstring and counts as
// a comment; one that follows code (x = """...""") is a string.
export function splitLines(lines, style) {
  // An open block comment or triple-quoted string carried over from earlier lines.
  let open = null;
  return lines.map((line) => {
    let code = '';
    let bare = '';
    let comment = '';
    let quote = null;
    let i = 0;
    while (i < line.length) {
      if (open) {
        const end = line.indexOf(open.close, i);
        const stop = end === -1 ? line.length : end + open.close.length;
        const text = line.slice(i, end === -1 ? line.length : end);
        if (open.isComment) {
          comment += text;
        } else {
          code += line.slice(i, stop);
          if (end !== -1) bare += open.close;
        }
        i = stop;
        if (end !== -1) open = null;
        continue;
      }
      const ch = line[i];
      if (quote) {
        code += ch;
        if (ch === '\\') {
          code += line[i + 1] ?? '';
          i += 2;
          continue;
        }
        if (ch === quote) {
          quote = null;
          bare += ch;
        }
        i++;
        continue;
      }
      if (style.triple && (line.startsWith('"""', i) || line.startsWith("'''", i))) {
        const close = line.slice(i, i + 3);
        const isComment = code.trim() === '';
        if (!isComment) {
          code += close;
          bare += close;
        }
        open = { close, isComment };
        i += 3;
        continue;
      }
      const block = style.block.find(([start]) => line.startsWith(start, i));
      if (block) {
        open = { close: block[1], isComment: true };
        i += block[0].length;
        continue;
      }
      const marker = style.line.find((m) => line.startsWith(m, i));
      if (marker) {
        comment += line.slice(i + marker.length);
        break;
      }
      const isLifetime = style.lifetimes && ch === "'" && !CHAR_LITERAL.test(line.slice(i));
      if ((ch === '"' || ch === "'" || ch === '`') && !isLifetime) quote = ch;
      code += ch;
      bare += ch;
      i++;
    }
    return { code, bare, comment };
  });
}
