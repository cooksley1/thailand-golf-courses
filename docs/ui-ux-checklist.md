# UI/UX checklist evidence

Copy to each repo as docs/ui-ux-checklist.md. Update in every
UI-changing commit. The pre-push gate fails UI commits without it.

## This change

- Date: 2026-12-30 legal and accessibility fixes
- Commit scope: round form aria-labels and public-post warning with rules link, footer operator, contact, storage and photo credit lines, new public/legal.html privacy and terms page, service worker v13 precaching legal page, checklist, README legal note
- Census regenerated: no, same control groups, legal page has links only
- Checker counts before/after: selected-aria 1 / 1
- Evidence: local 412px step-through of footer, rounds warning and legal page links, light and dark legal page by colour scheme, no sideways scroll. Live logged-in browser step-through owed by parent: this site has no login, so the signed-out live check at 412px is the remaining proof.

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

Round form inputs had placeholder-only names. Added aria-labels to name, course, date, time and note. No operator, contact, removal route or terms were shown. Added footer lines and legal page. Photo credit read as if it settled permission. Footer and legal page now say a credit is not a licence, with a removal email.
