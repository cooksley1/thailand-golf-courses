# thailand-golf-courses

## Mandatory pre-push gate (24 Dec 2026)

No push, publish or deploy without `node scripts/pre-push-gate.mjs`
passing on the exact changed-file list, from a full checkout at current
head with dependencies installed. Partial snapshots, targeted tests,
stale bases and deploy-only publishes never substitute. Order: gate,
push, CI green on that commit, publish, live build matches commit,
logged-in 412px step-through for UI changes. Full rules, audit and
receipt check: docs/PRE_PUSH_GATE.md. If the gate cannot run, stop and
report the blocker. Never skip it quietly.
