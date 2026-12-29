# UI/UX checklist evidence

Copy to each repo as docs/ui-ux-checklist.md. Update in every
UI-changing commit. The pre-push gate fails UI commits without it.

## This change

- Date: 2026-12-29 phone defects: stacked filters, install heading, theme toggle
- Commit scope: index.html theme toggle and dialog close, styles.css stacked filters and light theme, app.js theme handling, sw v12, checklist
- Census regenerated: no, same control groups, one toggle added
- Checker counts before/after: selected-aria 1 / 1
- Evidence: parent live retest at 412px light and dark owed, filters reachable, heading clear, toggle pressed matches

## Step-through, about 412px, logged in, light and dark

Every control group in the census, not only touched files.
Mark each pass, fail fixed, or unable to verify with interaction needed.

- [ ] Tabs and segmented controls: exactly one selected, check/bold/underline, aria-pressed/selected
- [ ] Presets, chips, toggles, checkboxes, switches
- [ ] Sliders and inputs: one editable home per setting, Edit jumps elsewhere
- [ ] Buttons: text never wraps, touch feedback under 100ms, focus ring visible
- [ ] Nothing scrolls sideways, tables stack
- [ ] Disclosures, sheets, menus: enter 200 to 300ms, exit faster, reduced motion fade
- [ ] Disabled controls state the reason, errors state the fix
- [ ] Empty states plain, destructive actions separated
- [ ] Copy: plain Australian English, zero em dashes, labels above fields

## Defects found and fixed this round

List each, or state none found after full census check.
