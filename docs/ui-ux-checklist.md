# UI/UX checklist evidence

Copy to each repo as docs/ui-ux-checklist.md. Update in every
UI-changing commit. The pre-push gate fails UI commits without it.

## This change

- Date:
- Commit scope:
- Census regenerated: yes/no (docs/ui-ux-census.md)
- Checker counts before/after:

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
