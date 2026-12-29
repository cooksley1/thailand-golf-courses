# Thailand Golf Courses

Free, offline-first Thailand golf database for one golfer based in Phra Khanong, Bangkok. Live: https://thailand-golf-courses.pages.dev/

This file is the recreation specification. With this repository, a developer or coding agent can rebuild the same app, data, layout, behaviour, offline mode and deployment without guessing. Pixel-perfect means: use the exact source files in this repo, the tokens and measurements below, and verify at 412 CSS px wide. Do not redesign.

## Product rules

- Default view: courses Glen can play only (240). Kantarat is Thai nationals only and excluded by default. Private/closed stay hidden until "Show all incl. private / Thai-only". Foreigner access is labelled on every card: confirmed (226), not confirmed phone first (24), Thai-only (1, Kantarat), no visitor access (27). Quick filter and Filters checkbox "Foreigners confirmed", plus Access select confirmed-only / unknown-only. Military/state courses checked individually 23 Dec 2026, 36 unknowns rechecked 29 Dec 2026 against official sites first: 12 confirmed (ACDC, Chulabhorn Dam, Adison, Sirikit Dam, Pakasai, Koh Hong, Recruit Training Center, Royal Thai Fleet A/B/C, Thong Yai, Ubonrat), 24 still unknown with checked-not-found basis in data. Dec 2025 Sattahip closure was SEA Games woodball, 2026 foreigner play evidenced. Photo gaps labelled checked, not found on cards.
- Default golfer count: 1, labelled "1 · Solo". Card and detail prices say solo total. Choosing 2 to 4 golfers changes labels to per-golfer plus group weekday total, and pre-fills live price checks.
- Default sort preset: "Best value nearby", balancing cost and distance so a cheap course hours away does not win. Value score = weekday solo total in baht + 10 baht per off-peak travel minute, then cost, then distance. Presets: Best value nearby, Cheapest (cost, distance, time), Closest, Easiest to play, Best rated. The three-level custom sort stays under Filters, defaulting value, cost, distance, with a Reset button.
- Sort metrics: best value, total cost, weekend cost, distance, travel time, easiest to reach, difficulty hardest first, course rating high first, par high first, holes most first, length longest first, senior deal first, name A to Z, or none for 2nd and 3rd. Missing values always sort last. Final tie-break: name.
- No external caddie booking options. The only caddie-picking link is GolfLand Thailand, https://golfland.asia/login, in the Caddies tab and every course detail. Wording: choose the course, then pick your caddie from profiles with reviews and requested tip; account needed; check booking fee and total before committing.
- No booking or payment in this app. Live checks read official sources and report; they never book.
- Unknown data is shown as "Checked, not found", never invented. Photos are course-specific and credited, or a labelled placeholder. Never reuse another course photo and never generate a course photo.
- Prices are THB per golfer. Solo total = weekday or weekend base price + caddie fee + cart fee + ฿500 typical caddie tip. If `allInclusive` is true, caddie and cart fees are not added again, tip still added. Missing base price gives no total.
- Cost bands, weekday solo total: green under ฿1,500, yellow ฿1,500 to ฿2,000, orange ฿2,001 to ฿2,500, red over ฿2,500, grey no price. Same colours on card dot and map pins, with legend.

## Architecture

- Static-first PWA on Cloudflare Pages. No framework, no build step, no paid services.
- `public/` is the deploy root. `public/index.html`, `public/styles.css`, `public/app.js` are the whole front end. Keep them as plain files; do not add a bundler.
- `public/_worker.js` is a Pages advanced-mode Worker. `public/_routes.json` routes only `/api/*` to the Worker, so browsing, search, filters, sort, map, cards and detail are static and do not consume the shared Worker request quota.
- Cloudflare D1 database `thailand-golf`, binding `DB`, schema in `schema.sql`. Tables: `posts`, `rounds`, `price_checks`, `research`, `rate_limits`.
- `wrangler.toml`: Pages project `thailand-golf-courses`, `pages_build_output_dir = "public"`, D1 binding `DB`.
- API, all JSON, `cache-control: no-store`:
  - `GET /api/health`
  - `GET|POST /api/posts`, post limit 20 per IP hash per day
  - `GET|POST /api/rounds`, `POST /api/rounds/join`, round limit 20 per day
  - `POST /api/price-check`, limit 60 per day, 6-hour D1 cache by course, date, golfer type, cart and caddy
  - `POST /api/research`, limit 30 per day
  - `POST /api/sync`, maximum 50 queued offline items, replayed through the same handlers
- Worker safety: HTTPS URLs only, private and localhost hosts rejected, 8-second fetch timeout, 400,000 character read cap, THB amounts 300 to 30,000 extracted, input lengths capped, rate-limit keys are SHA-256 IP hashes with date, never raw IPs.
- Client API guard: calls only on user action or opening Rounds, GET cache 5 minutes, offline writes queue in `localStorage` and sync on reconnect.

## Data

- `public/data/index.json`: `{generated, count, playable, chunks, checks}`. Current data: generated 2026-12-29, 278 courses, 240 playable, 27 chunks.
- `public/data/courses-0.json` to `courses-26.json`: arrays of course objects, fetched in parallel and flattened. Chunking keeps each file small and cacheable.
- Course fields: `id`, `slug`, `name`, `region`, `province`, `playable`, `foreignerAccess` (confirmed/unknown/thai_only/no), `foreignerNote`, `foreignerChecked`, `access`, `detail`, `style`, `review`, `lat`, `lng`, `km`, `offpeak`, `peak`, `ease`, `transportCost`, `transportNote`, `holes`, `par`, `lengthYards`, `slope`, `rating`, `difficulty`, `designer`, `opened`, `signatureHoles`, `layoutNote`, `scorecard`, `holeMapUrl`, `flyoverUrl`, `photo`, `photoCredit`, `photoLicence`, `photoSource`, `priceLow`, `priceHigh`, `caddieFee`, `cartFee`, `allInclusive`, `priceBasis`, `priceChecked`, `senior`, `residentNote`, `caddyRequired`, `facilities`, `policies`, `nightGolf`, `walkable`, `cartMandatory`, `practiceRange`, `stayNote`, `website`, `bookingUrl`, `directoryUrl`, `phone`, `sources`, `sourcesChecked`, `notFound`, `lastChecked`, `researchedAt`.
- Legacy fields may exist in data (`externalCaddy`, `externalCaddyRules`, `caddyBookingUrl`, `caddyPolicyChecked`, `caddyPolicySource`) but must not be displayed. External caddie options were removed by Glen on 23 Dec 2026.
- Coverage at export: hole maps 255 of 278, scorecards 265 of 278, slope 182, rating 181, coordinates 262, weekday price 206, weekend price 203. Photo field present on 91 records, 89 verified course-specific with credit. Do not claim full photo coverage.
- `notFound` is a JSON string mapping field name to what was checked and not found. Detail shows it in a collapsed "Checked, not found (n fields)" section.
- `enrich/` holds research scripts and summaries: `fetch_photos.py`, `finalize_photos.py`, `merge.mjs`, `photos.json`, `holemaps.json`, `photos-summary.md`, `holemaps-summary.md`, `farang.md`. `enrich/cache.json` and `__pycache__` are excluded from Git.
- Research rule: check the official course website first, then golf directories. Record source and date. A club that publishes no visitor price is labelled that way; secondary prices are labelled, never presented as official.

## Layout and design tokens

Verify at 412 CSS px, Google Pixel 9 Pro XL. Nothing scrolls sideways. Button text never wraps. Focus ring is never removed.

Tokens in `public/styles.css`:

```css
--bg:#0e1512; --card:#18211c; --ink:#f2f5f3; --mut:#a9b8ae;
--acc:#34d399; --line:#2a3830;
--press:90ms; --enter:250ms cubic-bezier(0,0,.2,1);
```

- Font: system-ui stack, 16px base, line-height 1.4. No thin fonts on small text.
- Header: static, background `rgba(11,61,46,.97)`, padding 12px. No pinned wall of dropdowns. Search, one-tap quick filters, Show first preset and Filters button only.
- Title "Thailand golf", 18px. Subtitle 12px `#cfe8da`: "240 courses you can play · 278 in database incl. private · works offline".
- Quick filters: one horizontal scroll row, scrollbar hidden, pill buttons Under ฿2,000, Within 60 min, Senior deal, Walkable, ★ Saved, pressed state accent. They toggle the matching Filters controls. Show first preset select plus Filters button with active count, count line with Clear filters when active.
- Custom sort bar, inside Filters under a "Custom sort order" disclosure: 1st, then, then selects plus Reset. Short option labels Best value, Cost ↑, Distance ↑, Time ↑. Changing it sets the preset to Custom.
- Inputs, selects, buttons: radius 10px, 1px `--line` border, background `#101a15`, padding 9px 10px, minimum height 44px. Buttons background `#14532d`, active scale 0.97 in 90ms, selected tab `--acc` background with `#06281c` text.
- Focus visible: 3px solid `#facc15`, offset 2px.
- Tabs: Courses, Map, Rounds, Caddies, fixed to the bottom near the thumb, four equal buttons, safe-area padding, body bottom padding 140px so content and the compare bar clear them.
- Main: padding 0 12px 24px, max-width 900px, centred.
- Card: `--card` background, 1px border, radius 14px, margin 10px 0, entrance fade and 8px rise in 250ms ease-out. Photo banner 130px high, object-fit cover. No-photo band 54px, label "No verified photo yet" or "Photo unavailable offline". Photo credit 11px muted.
- Whole card top is one tap target opening detail. Name 18px bold. Subtitle 13px muted: province, region, visitors can play or private/unconfirmed.
- Card facts grid: 2 columns at phone width, 3 columns wider, gap 6px. Six facts, value 15 to 16px bold over 12px muted detail: solo total weekday with band dot and weekend total; distance km with off-peak and peak minutes; par with holes and yardage; difficulty band with slope and rank `#n/N`; course rating; senior deal yes or none verified. Below: access line, visitors can play or private/unconfirmed, plus night golf, cart compulsory or walkable, practice range. Unknown values show ? and say unknown, never invented.
- Difficulty bands by slope: 135+ Very hard, 128+ Challenging, 120+ Moderate, 113+ Friendly, below Easy, missing Unknown. Rank is hardest slope = #1 among courses with slope.
- Senior deal means a verified senior 55+ or resident offer Glen can use at 56. A note saying no senior deal found, senior tees only, or 60+ only where he does not qualify is not a deal and must not match the Senior deal filter, chip, sort or compare.
- Card actions: Save and Compare, equal width. Pick 2 or 3 courses, compare bar sits above the bottom tabs, Compare opens a side-by-side table: weekday and weekend solo total, distance, travel and peak, par and holes, length, difficulty with slope and rank, rating, access, senior deal, walkable.
- More filters: 2-column grid, 44px rows, checkbox 20px paired with its label. Max weekday total, max travel minutes, slope at least, rating at least, include unknown slope/rating checked by default, night golf, senior deal, walkable, practice range, favourites only.
- Map: height 70svh, radius 14px, offline SVG Thailand outline, graticule with degree labels, 14 city labels, Phra Khanong home marker at 13.715, 100.595. Pins 16px circles, 2px white border, cost-band colour. Clusters 26px pale circles with count, tap zooms. Overlap nudging for small sets. Drag to pan, zoom in and out buttons, Fit filtered and All Thailand toggle. Courses without coordinates are named under the map with detail buttons, never silently dropped and never given guessed coordinates.
- Dialog: radius 16px, width min(94vw, 720px), max-height 92svh, padding 16px, backdrop rgba(0,0,0,.7). Long URLs wrap anywhere.
- Reduced motion: animations off, opacity transition 150ms, no press scale.
- Meta: description, theme-color `#0b3d2e`, Open Graph title, description, type and preview image `/icon-512.png`, Twitter summary card, manifest, SVG and PNG icons.

## Behaviour

- Load: fetch `data/index.json`, fetch all chunks in parallel, compute slope ranks, fill region select, render list and map, sync offline queue. Failure message tells the user to reconnect once to cache data.
- Search matches name, region and province. Region filter exact. Access default playable. Max cost uses weekday solo total. Slope and rating minimums honour include-unknown. Travel maximum uses off-peak minutes.
- List shows 30 cards, "Show more" adds 30. Any control change resets to 30. Count reads "n courses". Empty state: "No courses match. Loosen filters or show all."
- Favourites persist in `localStorage` under `favs`. Queue persists under `queue`.
- Detail dialog: photo and credit, distance, course facts, solo totals, review, Farang Golf guide link for Katathong, Royal Bang Pa In, Alpine, Laem Chabang and Nikanti, access, price basis, senior/expat note, difficulty, caddie rule, GolfLand pick-your-caddie link, facilities, policies, transport, designer/opened, signature holes, stay nearby, official website, booking, directory, hole map, flyover, directions, phone, layout and scorecard section, live price check form, research button, checked-not-found fields, sources checked.
- Live price check form: date required, time default 09:00, golfers default from the golfers control (solo by default), golfer type senior 55+ expat, visitor or Thai resident, cart and caddy checked. Result states status, note, checked time, source link and total per player. Availability is never claimed without a club tee sheet.
- Rounds tab: Farang Golf Clubhouse link-out panel, because it has no public API, feed or embed. Then post-a-round form and rounds list with Join. No standalone clubhouse board.
- Caddies tab: pick your caddie, compulsory caddie note, tip guidance, solo pricing note, GolfLand card and link, club caddie fallback. No Panya, Gong Golf, IMG Tour or other external caddie options.
- Install: "Install / offline" button opens guidance with live cache status, Install now when Chrome offers a prompt, Android and iPhone steps, aeroplane-mode test.

## Offline

- Service worker cache `thai-golf-v13`, image cache `thai-golf-v13-img`. Bump the version on every deploy that changes shell or data.
- Install precaches `/`, `/index.html`, `/styles.css`, `/app.js`, `/legal.html`, `/manifest.webmanifest`, `/icon.svg`, `/data/index.json`, then every course chunk.
- App shell is network-first with cache fallback, so fixes land at once. Course data is cache-first, refreshed in background. Photos are cache-first after first view. API requests are never cached by the service worker.
- Offline: search, filters, sort, cards, detail and map work from cache. Posts, rounds, joins, price checks and research queue and sync through `/api/sync` on reconnect. Header pill and footer show online or offline and queued count.

## Deploy, one batch

- Free Cloudflare Pages project `thailand-golf-courses`, production branch `main`, D1 binding `DB`. Nothing paid.
- `deploy-one-batch.mjs` deploys `public/` in one Cloudflare execute call: it hashes every asset the Pages way (Blake3 of base64 plus extension, first 32 hex chars), embeds gzip assets, then checks missing hashes and deploys only missing assets in one batch run. Two approvals maximum, not one per file.
- Before deploying: `node --check public/app.js`, bump service worker version if shell or data changed, confirm no secrets in the repo, confirm sort default is Best value nearby (value, cost, distance), golfers default solo, and no external caddie links except GolfLand.
- After deploying: verify the production URL returns the new title, then step through at 412px: cards, sort change, golfers change, map pins and cluster zoom, detail with GolfLand link, Caddies tab, install panel, offline reload. Report photo and hole-map coverage honestly; do not claim complete coverage.
- GitHub: public repository `cooksley1/thailand-golf-courses`. Source of truth for code, data and this specification. PNG icons are binary and may be absent from a text snapshot push; `public/icon.svg` is the text icon source, regenerate PNGs from it if missing.

## Operator, privacy and terms

- Operator: The Slow Travel Planner, ABN 83 769 682 696. Contact, corrections, post removal and photo removal: admin@theslowtravelplanner.com.
- `public/legal.html` is the privacy and terms page, linked from the footer and the round form. It states storage on device and server, retention as coded (rounds stop showing the day after the round date, rows kept until operator removal), posting rules and moderation, and that a photo credit is not a licence.
- Public posting stays on and the 86 rights-reserved hotlinked photos stay in place until Glen decides otherwise. Do not delete or replace them, and do not switch posting off, without his decision.
