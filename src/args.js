import { SEVERITIES } from './rules.js';

export class UsageError extends Error {}

export function parseArgs(argv) {
  const opts = {
    paths: [],
    excludes: [],
    level: 'medium',
    json: false,
    diff: false,
    staged: false,
    strict: false,
    base: null,
    color: null,
    help: false,
    version: false,
    rules: false,
  };

  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    if (arg === '--') {
      opts.paths.push(...argv.slice(i + 1));
      break;
    }
    let inline = null;
    if (arg.startsWith('--') && arg.includes('=')) {
      inline = arg.slice(arg.indexOf('=') + 1);
      arg = arg.slice(0, arg.indexOf('='));
    }
    const value = () => {
      if (inline !== null) return inline;
      const next = argv[++i];
      if (next === undefined || next.startsWith('-')) throw new UsageError(`${arg} needs a value`);
      return next;
    };

    switch (arg) {
      case '--diff':
        opts.diff = true;
        break;
      case '--staged':
        opts.staged = true;
        break;
      case '--strict':
        opts.strict = true;
        break;
      case '--base':
        opts.base = value();
        break;
      case '--level':
        opts.level = value();
        break;
      case '--exclude':
        opts.excludes.push(value());
        break;
      case '--json':
        opts.json = true;
        break;
      case '--rules':
        opts.rules = true;
        break;
      case '--no-color':
        opts.color = false;
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '-v':
      case '--version':
        opts.version = true;
        break;
      default:
        if (arg.startsWith('-')) throw new UsageError(`unknown option ${arg}`);
        opts.paths.push(arg);
    }
  }

  if (!SEVERITIES.includes(opts.level)) {
    throw new UsageError(`--level must be high, medium or low, not "${opts.level}"`);
  }
  if (opts.staged && (opts.diff || opts.base)) {
    throw new UsageError('--staged cannot be combined with --diff or --base');
  }
  if (opts.base) opts.diff = true;
  if (opts.strict && !opts.diff && !opts.staged) {
    throw new UsageError('--strict needs --diff, --base or --staged');
  }
  return opts;
}
