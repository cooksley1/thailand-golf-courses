# Mandatory pre-push testing gate (24 Dec 2026)

No push, publish or deploy without this gate passing on the exact files
being pushed. No exceptions for small changes, doc changes that ride with
code, credit shortages, or time pressure. If the gate cannot run, the
work stops and the blocker is reported. It is never skipped quietly.

## Why this exists

GitHub failures kept reaching Glen after changes were called done:
Frontend Check and Edge Function Compile Check failed on commits
ffc9701 and dd3149f on 24 Dec 2026, after targeted tests had passed.
The audit found five causes, all process, none mysterious:

1. Partial snapshots. Work was done in folders holding only the changed
   files, with no package.json, lockfile or node_modules, so the full
   suite, typecheck and build could not run at all. Targeted tests on a
   stale base stood in for them.
2. Targeted tests treated as proof. A new guard test passing says
   nothing about the other 2,000 tests, the typechecker, or whether an
   edge function compiles. FIX-230 shipped an undefined variable in
   generate-plan that deno check catches in seconds.
3. Publish before CI. Deploy-only publishes went out while GitHub
   Actions results were unreadable through the connector, so red CI was
   discovered by Glen's phone notifications, not by the process.
4. Credit pressure. Lovable credits running out mid-round pushed work
   to GitHub-first deploy-only, and the testing steps that Lovable
   rounds usually carried were dropped with the credits.
5. Rules without a checker. The testing rules lived in AGENTS.md and
   memory as prose. Nothing failed when they were skipped, so under
   time pressure they were skipped. A written rule with no check behind
   it is not done.

## The gate

Run from a full checkout at the current head, dependencies installed:

```bash
GATE_CHANGED_FILES="path/one.ts,path/two.ts" node scripts/pre-push-gate.mjs
```

List every file in the push. The gate fails closed:

- Package apps: lockfile, node_modules, src and tsconfig must exist,
  then typecheck, full test suite, production build, lint on changed
  files, copy style,
  supabase refs, android portability and dependency audit where the
  app has them.
- Static and worker apps: syntax check on every shipped JS file, all
  worker tests, data index row count against its chunks, asset build.
- Edge functions: every changed function gets deno check. A _shared
  change checks every entrypoint. An unknown changed list fails.
- Typecheck is a ratchet. Baseline defaults to 0 errors. Retirement GC
  carries 48 legacy errors at 24 Dec 2026, committed in
  .pre-push-gate-baseline.json. The gate fails if the count rises or any
  error sits in a changed file. Fixing errors lowers the baseline in
  the same commit. It never goes up.
- Zero em dashes in changed text files.
- No skip flag exists. SKIP, GATE_SKIP and --skip fail the gate.

A receipt records the changed-file hash. Before pushing, verify it:

```bash
GATE_CHANGED_FILES="path/one.ts,path/two.ts" node scripts/pre-push-gate.mjs --verify-receipt
```

Files changed after the gate, or a receipt over 2 hours old, fail.

## Order of operations, every change

1. Full checkout at current head. Never edit a partial snapshot.
2. Make the change. Add or update guard tests in the same commit.
3. Run the gate on the exact changed list. Fix and rerun whole gate.
4. Push. Confirm CI green on that commit before publishing. If CI
   results cannot be read, say so plainly and wait or check another
   way. Unreadable is not green.
5. Publish or deploy. Confirm the live build matches the pushed commit.
6. UI or UX change: logged-in browser step-through at about 412px,
   clicking the real controls in sequence, light and dark, taps, exits,
   gestures and reduced motion. Report failures, fix, retest.
7. Report what was verified, with counts, and what was not checked.

## Apps covered

- Slow Travel Planner (cooksley1/slowtravel): gate script, check:gate,
  existing Frontend, Edge, Syntax, Security and docs workflows.
- Continuous Improvement Helper (cooksley1/ciflow): gate script,
  check:gate, gate workflow.
- Retirement GC (cooksley1/retirementgc): gate script, check:gate,
  gate workflow.
- Thailand Golf Courses (cooksley1/thailand-golf-courses): gate script,
  gate workflow. No package.json by design, static PWA.
- Thailand Rental Contract Checker
  (cooksley1/thailand-rental-contract-checker): gate script, gate
  workflow ahead of deploy.
- Wayfare Budget: Lovable only, no GitHub repo found on 24 Dec 2026.
  The gate rule still applies before any Lovable publish: full tests
  and typecheck in the Lovable round, then the 412px step-through.
  Getting it into GitHub is the durable fix.

CI workflows are the backstop, not the gate. They run after push, so a
red workflow still means the pre-push gate was skipped or incomplete.
Treat any red CI as a process failure to report, not just a bug to fix.
