const STYLES = {
  slash: { line: ['//'], block: [['/*', '*/']] },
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
    'js jsx ts tsx mjs cjs mts cts java kt kts scala go rs c h cc cpp cxx hpp hh cs swift dart groovy zig m mm',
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

// Splits each line into its code and comment text. Strings are kept in `code`
// so that comment markers inside them (URLs, "#") are not mistaken for comments.
// Python triple-quoted strings are treated as comments, since that is where
// docstrings put their prose.
export function splitLines(lines, style) {
  let closeToken = null;
  return lines.map((line) => {
    let code = '';
    let comment = '';
    let quote = null;
    let i = 0;
    while (i < line.length) {
      if (closeToken) {
        const end = line.indexOf(closeToken, i);
        if (end === -1) {
          comment += line.slice(i);
          break;
        }
        comment += line.slice(i, end);
        i = end + closeToken.length;
        closeToken = null;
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
        if (ch === quote) quote = null;
        i++;
        continue;
      }
      if (style.triple && (line.startsWith('"""', i) || line.startsWith("'''", i))) {
        closeToken = line.slice(i, i + 3);
        i += 3;
        continue;
      }
      const block = style.block.find(([open]) => line.startsWith(open, i));
      if (block) {
        closeToken = block[1];
        i += block[0].length;
        continue;
      }
      const marker = style.line.find((m) => line.startsWith(m, i));
      if (marker) {
        comment += line.slice(i + marker.length);
        break;
      }
      if (ch === '"' || ch === "'" || ch === '`') quote = ch;
      code += ch;
      i++;
    }
    return { code, comment };
  });
}
