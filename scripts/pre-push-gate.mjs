#!/usr/bin/env node
/*
Mandatory pre-push gate for Glen's apps (24 Dec 2026).

Fail closed by design:
- A partial snapshot cannot pass. Package apps need a lockfile,
  node_modules, src and tsconfig in the same tree.
- Targeted tests never substitute for the full suite.
- Changed edge functions need deno check. If the changed list is
  unknown, the gate fails and says how to supply it.
- No skip flag. SKIP, GATE_SKIP or --skip fail the gate.
- A receipt in the temp dir records the changed-file hash, so a push
  step can verify the gate ran on exactly these files, recently.

Usage:
  node scripts/pre-push-gate.mjs
  GATE_CHANGED_FILES="src/a.ts,supabase/functions/x/index.ts" node scripts/pre-push-gate.mjs
  node scripts/pre-push-gate.mjs --changed src/a.ts --changed supabase/functions/x/index.ts
  node scripts/pre-push-gate.mjs --verify-receipt

In CI set GATE_CI=1. Dependencies must already be installed by the
workflow (npm ci or bun install). The gate never installs, publishes,
deploys or pushes.
*/
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const args = process.argv.slice(2);
const failures = [];
const steps = [];

if (process.env.SKIP || process.env.GATE_SKIP || args.includes('--skip')) {
  console.error('FAIL: skip flags are not allowed. Fix the failing check or stop and report it.');
  process.exit(1);
}

function changedFiles() {
  const fromArgs = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--changed' && args[i + 1]) fromArgs.push(args[i + 1]);
  }
  const fromEnv = (process.env.GATE_CHANGED_FILES || '')
    .split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  let files = [...fromArgs, ...fromEnv];
  if (!files.length && existsSync(join(root, '.git'))) {
    const r = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
    if (r.status === 0) {
      files = r.stdout.split('\n').filter(Boolean)
        .map((line) => line.slice(3).split(' -> ').pop().trim());
    }
  }
  return [...new Set(files)].sort();
}

const changed = changedFiles();
const changedHash = createHash('sha256')
  .update(changed.map((f) => {
    const p = join(root, f);
    const body = existsSync(p) && statSync(p).isFile() ? readFileSync(p) : Buffer.from('missing');
    return `${f}:${createHash('sha256').update(body).digest('hex')}`;
  }).join('\n'))
  .digest('hex');
const receiptPath = join(tmpdir(), `pre-push-gate-${createHash('sha256').update(root).digest('hex').slice(0, 16)}.json`);

if (args.includes('--verify-receipt')) {
  if (!existsSync(receiptPath)) {
    console.error('FAIL: no gate receipt. Run node scripts/pre-push-gate.mjs first.');
    process.exit(1);
  }
  const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
  const ageMs = Date.now() - Date.parse(receipt.finishedAt);
  if (receipt.changedHash !== changedHash) {
    console.error('FAIL: files changed since the gate ran. Run the gate again.');
    process.exit(1);
  }
  if (ageMs > 2 * 60 * 60 * 1000) {
    console.error('FAIL: gate receipt is over 2 hours old. Run the gate again.');
    process.exit(1);
  }
  console.log(`PASS: gate receipt fresh, ${receipt.steps.length} steps, hash ${changedHash.slice(0, 12)}`);
  process.exit(0);
}

function run(label, command, cmdArgs) {
  console.log(`\n==> ${label}: ${command} ${cmdArgs.join(' ')}`);
  const started = Date.now();
  const r = spawnSync(command, cmdArgs, { cwd: root, stdio: 'inherit', shell: false });
  const ok = r.status === 0;
  steps.push({ label, command: `${command} ${cmdArgs.join(' ')}`, ok, ms: Date.now() - started });
  if (!ok) failures.push(label);
  return ok;
}

function fail(label, message) {
  console.error(`\nFAIL: ${label}: ${message}`);
  steps.push({ label, command: 'gate check', ok: false, ms: 0 });
  failures.push(label);
}

function has(path) { return existsSync(join(root, path)); }

const pkgPath = join(root, 'package.json');
const pkg = has('package.json') ? JSON.parse(readFileSync(pkgPath, 'utf8')) : null;
const scripts = pkg?.scripts || {};

if (pkg) {
  const lock = ['package-lock.json', 'bun.lock', 'bun.lockb', 'pnpm-lock.yaml', 'yarn.lock'].find(has);
  if (!lock) fail('complete checkout', 'package.json with no lockfile. This looks like a partial snapshot. Get a full checkout at the current head, install, then run the gate.');
  if (!has('node_modules')) fail('complete checkout', 'node_modules missing. Run npm ci (or bun install) in a full checkout first. The gate does not install.');
  if (!has('src')) fail('complete checkout', 'src missing. Partial snapshot cannot pass.');
  if (!has('tsconfig.json')) fail('complete checkout', 'tsconfig.json missing. Partial snapshot cannot pass.');

  if (!failures.length) {
    // Typecheck ratchet: baseline defaults to 0. An app with legacy
    // errors commits .pre-push-gate-baseline.json {typecheckErrors: n}.
    // The gate fails if the count rises, or if any error is in a changed
    // file. Baseline may only shrink. Fixing errors must lower it in the
    // same commit, so the debt cannot quietly grow back.
    const baseline = has('.pre-push-gate-baseline.json')
      ? JSON.parse(readFileSync(join(root, '.pre-push-gate-baseline.json'), 'utf8'))
      : {};
    const allowed = baseline.typecheckErrors || 0;
    const tc = spawnSync('npx', ['tsc', '--noEmit'], { cwd: root, encoding: 'utf8' });
    const tcOut = `${tc.stdout || ''}${tc.stderr || ''}`;
    const tcErrors = tcOut.split('\n').filter((l) => /error TS\d+/.test(l));
    const inChanged = tcErrors.filter((l) => changed.some((f) => l.startsWith(`${f}(`)));
    console.log(`\n==> typecheck: ${tcErrors.length} errors, baseline ${allowed}, in changed files ${inChanged.length}`);
    if (tcErrors.length > allowed || inChanged.length) {
      console.error(tcOut.slice(-6000));
      fail('typecheck', `${tcErrors.length} errors against baseline ${allowed}, ${inChanged.length} in changed files.`);
    } else {
      steps.push({ label: `typecheck (${tcErrors.length}/${allowed} baseline)`, command: 'npx tsc --noEmit', ok: true, ms: 0 });
      if (tcErrors.length < allowed) {
        console.log(`Baseline can shrink to ${tcErrors.length}. Lower .pre-push-gate-baseline.json in this commit.`);
      }
    }
    if (scripts.test) run('full test suite', 'npm', ['test']);
    else fail('full test suite', 'no test script in package.json. Add one, then run the gate.');
    if (scripts.build) run('production build', 'npm', ['run', 'build']);
    else fail('production build', 'no build script in package.json.');
    // Lint changed source files only. Full-repo lint carries legacy
    // formatting debt in some apps and would block every push, which
    // teaches bypassing. New code must be clean.
    const lintTargets = changed.filter((f) => /\.(ts|tsx|js|jsx|mjs)$/.test(f) && has(f));
    if (scripts.lint && lintTargets.length) run('lint changed files', 'npx', ['eslint', ...lintTargets]);
    if (has('scripts/check-copy-style.mjs')) run('copy style', 'node', ['scripts/check-copy-style.mjs']);
    if (scripts['check:supabase-refs']) run('supabase refs', 'npm', ['run', 'check:supabase-refs']);
    if (scripts['check:android-portability']) run('android portability', 'npm', ['run', 'check:android-portability']);
    if (lock === 'package-lock.json' && !process.env.GATE_NO_AUDIT) {
      run('dependency audit (high)', 'npm', ['audit', '--audit-level=high']);
    }
  }
} else {
  // Static and worker apps: syntax-check every shipped JS entry, run tests.
  const jsFiles = [];
  for (const dir of ['public', 'worker/src', 'functions']) {
    if (!has(dir)) continue;
    for (const name of readdirSync(join(root, dir))) {
      if (name.endsWith('.js') || name.endsWith('.mjs')) jsFiles.push(`${dir}/${name}`);
    }
  }
  if (!jsFiles.length) fail('static app', 'no package.json and no shipped JS found. Unknown app shape, gate cannot pass it.');
  for (const f of jsFiles) run(`syntax ${f}`, 'node', ['--check', f]);
  if (has('worker/test')) {
    const tests = readdirSync(join(root, 'worker/test')).filter((n) => n.endsWith('.test.mjs'));
    if (!tests.length) fail('worker tests', 'worker/test exists but holds no tests.');
    for (const t of tests) run(`worker test ${t}`, 'node', ['--test', `worker/test/${t}`]);
  }
  if (has('public/data/index.json')) {
    try {
      const index = JSON.parse(readFileSync(join(root, 'public/data/index.json'), 'utf8'));
      const chunks = index.chunks || 0;
      let total = 0;
      for (let i = 0; i < chunks; i += 1) {
        const rows = JSON.parse(readFileSync(join(root, `public/data/courses-${i}.json`), 'utf8'));
        total += rows.length;
      }
      if (index.count && total !== index.count) {
        fail('data index', `index count ${index.count} but chunks hold ${total} rows.`);
      } else {
        steps.push({ label: 'data index', command: 'gate check', ok: true, ms: 0 });
        console.log(`\n==> data index: ${total} rows across ${chunks} chunks, matches index`);
      }
    } catch (error) {
      fail('data index', String(error.message || error));
    }
  }
  if (has('scripts/build-assets.mjs')) run('build assets', 'node', ['scripts/build-assets.mjs']);
}

// UI/UX enforcement (25 Dec 2026): selected states, duplicate inputs,
// em dashes, focus ring, sideways scroll, motion tokens, ratcheted
// baseline, plus checklist evidence for UI-changing commits.
if (has('scripts/ui-ux-check.mjs')) run('ui/ux enforcement', 'node', ['scripts/ui-ux-check.mjs']);
else fail('ui/ux enforcement', 'scripts/ui-ux-check.mjs missing. Install canonical checker, write baseline, commit census and checklist.');

// Edge functions: changed functions must compile. Unknown change list fails.
if (has('supabase/functions')) {
  const touched = changed.filter((f) => f.startsWith('supabase/functions/'));
  const sharedTouched = touched.some((f) => f.startsWith('supabase/functions/_shared/'));
  if (!changed.length) {
    fail('edge compile', 'supabase/functions exists but the changed-file list is empty or unknown. Supply GATE_CHANGED_FILES or --changed for every file in this push. Unknown never passes.');
  } else if (touched.length) {
    const names = new Set(touched.map((f) => f.split('/')[2]).filter((n) => n && n !== '_shared'));
    if (sharedTouched) {
      // Shared code can break every importer. Check all entrypoints.
      for (const name of readdirSync(join(root, 'supabase/functions'))) {
        if (name !== '_shared' && has(`supabase/functions/${name}/index.ts`)) names.add(name);
      }
    }
    const deno = spawnSync('deno', ['--version'], { encoding: 'utf8' });
    if (deno.status !== 0) {
      fail('edge compile', 'deno is not installed, so changed edge functions cannot be checked. Install deno, then run the gate.');
    } else {
      for (const name of [...names].sort()) {
        const entry = `supabase/functions/${name}/index.ts`;
        if (!has(entry)) continue;
        const cfg = has('supabase/functions/deno.json')
          ? ['check', '--no-lock', '--config', 'supabase/functions/deno.json', entry]
          : ['check', '--no-lock', entry];
        run(`deno check ${name}`, 'deno', cfg);
      }
    }
  } else {
    console.log('\n==> edge compile: no supabase/functions files in the changed list');
    steps.push({ label: 'edge compile (none changed)', command: 'gate check', ok: true, ms: 0 });
  }
}

// Em dash guard on changed text files. The character itself is the rule.
for (const f of changed) {
  if (!/\.(md|ts|tsx|js|jsx|mjs|html|css|json)$/.test(f)) continue;
  const p = join(root, f);
  if (!existsSync(p) || !statSync(p).isFile()) continue;
  const text = readFileSync(p, 'utf8');
  if (text.includes('\u2014') && !f.endsWith('pre-push-gate.mjs')) {
    fail(`em dash in ${f}`, 'zero em dashes in new writing and app copy. Use a comma, colon or full stop.');
  }
}

console.log('\n================ GATE SUMMARY ================');
for (const s of steps) console.log(`${s.ok ? 'PASS' : 'FAIL'}  ${s.label}`);
if (failures.length) {
  console.error(`\nGATE FAILED: ${failures.join(', ')}. Do not push or publish. Fix, then run the whole gate again.`);
  process.exit(1);
}
writeFileSync(receiptPath, JSON.stringify({
  finishedAt: new Date().toISOString(), root, changed, changedHash, steps,
}, null, 2));
console.log(`\nGATE PASSED: ${steps.length} steps. Receipt ${receiptPath}`);
console.log('Next, in order: push, confirm CI green on that commit, publish, confirm live build matches, logged-in 412px step-through for UI changes.');
