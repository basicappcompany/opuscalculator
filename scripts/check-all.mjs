// One command that checks everything: every tool, every converter, every calculator, the pages, the links, accessibility and the
// browser tests. Stops at the first failing step and prints a table of what passed.
//
//   npm run check:all              the live site as it deploys, plus every tool page (TOOLS_WAVE=3)
//   npm run check:all -- --every   also builds ALL 1,498 calculator pages (cohorts 2 and 3 on, local only) so each one is checked
//   npm run check:all -- --quick   skips the browser steps (accessibility and end-to-end)
//
// It sets the flags itself, so nothing is left switched on in your shell. The cohort and gate overrides only work on this machine
// (the build refuses them on Cloudflare or CI), and nothing here changes what is published.
import { spawnSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const every = args.has('--every');
const quick = args.has('--quick');

// TOOLS_WAVE=3 is refused by the tool-wave gate unless the evidence exists, so this local check skips it (ignored on CI and Cloudflare Pages).
const env = { ...process.env, TOOLS_WAVE: '3', PROMOTION_GATE_SKIP: 'local-only' };
if (every) Object.assign(env, { COHORT_2_PUBLISHED: 'true', COHORT_3_PUBLISHED: 'true', PROMOTION_GATE_SKIP: 'local-only' });

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const steps = [
  ['Lockfile, lint, types, all unit tests, build (every calculator, converter and tool page)', ['run', 'verify']],
  ['Counts and quality gate for every calculator and converter', ['run', 'count']],
  ['Links and orphan pages across the built site', ['run', 'audit']],
  ...(quick
    ? []
    : [
        ['Accessibility (axe, reflow, keyboard)', ['run', 'a11y']],
        ['Browser tests: calculators, converters, tables', ['run', 'e2e', '--', '--project=chromium']],
      ]),
];

const results = [];
for (const [name, argv] of steps) {
  console.log(`\n=== ${name}\n    npm ${argv.join(' ')}${every ? '   (all cohorts on)' : ''}\n`);
  const started = Date.now();
  const run = spawnSync(npm, argv, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  const seconds = Math.round((Date.now() - started) / 1000);
  results.push({ name, ok: run.status === 0, seconds });
  if (run.status !== 0) break;
}

console.log('\n==== Summary');
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${String(r.seconds).padStart(4)} s  ${r.name}`);
const skipped = steps.length - results.length;
if (skipped > 0) console.log(`Not run (an earlier step failed): ${skipped}`);
if (quick) console.log('Skipped on purpose (--quick): accessibility and browser tests.');
console.log('Not covered by this command: visual baselines (npm run visual), Lighthouse (npm run lighthouse), npm audit.');
process.exit(results.every((r) => r.ok) && skipped === 0 ? 0 : 1);
