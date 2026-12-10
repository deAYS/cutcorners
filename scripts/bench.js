// Times a full `cutcorners` scan of a folder, Node startup included.
// Usage: node scripts/bench.js <folder> [runs]
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'cutcorners.js');
const dir = resolve(process.argv[2] ?? '.');
const runs = Number(process.argv[3] ?? 5);

const run = (...args) =>
  spawnSync(process.execPath, [bin, '--json', ...args], { cwd: dir, encoding: 'utf8' });

const times = [];
for (let i = 0; i < runs; i++) {
  const start = performance.now();
  run();
  times.push(performance.now() - start);
}
times.sort((a, b) => a - b);

const result = JSON.parse(run('--level', 'low').stdout);
const ms = (t) => `${Math.round(t)} ms`;
console.log(`folder:        ${dir}`);
console.log(`files scanned: ${result.filesScanned}`);
console.log(`findings:      ${JSON.stringify(result.counts)}`);
console.log(`runs:          ${runs}`);
console.log(`median:        ${ms(times[Math.floor(runs / 2)])}`);
console.log(`min / max:     ${ms(times[0])} / ${ms(times[runs - 1])}`);
