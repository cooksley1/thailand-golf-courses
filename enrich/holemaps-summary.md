# Hole maps, layout and scorecard enrichment: summary

Date: 23 December 2026. Output file: `holemaps.json` in this folder, keyed by course id as `{id: {holeMapUrl?, flyoverUrl?, scorecard?, layoutNote?, source}}`. Site code and course data were not edited.

## Coverage

- Courses in data: 278. With `holeMapUrl` at start: 47. Missing at start: 231.
- New `holeMapUrl` found: 208 of the 231 missing. Still not found: 23, listed below.
- If the parent integrates all 208, hole-map coverage becomes 255 of 278 courses (91.7 percent).
- Entries in `holemaps.json`: 212. That is 208 with a hole map, plus 4 layout or scorecard only entries (ids 126, 174, 228, 240).
- New hole maps by source type: TheGrint GPS and scorecard page 97, Hole19 mapped course page with scorecard 54, GolfCore traced course map page 36, official website page 9, GolfPass scorecard-and-layout page 8, GolfSavers course layout image 4.
- Scorecard text: missing on 25 courses at start. Entries added for 12. Of those, 6 carry usable par or tee figures (ids 52, 123, 125, 139, 163, 243, some with conflicts stated in the text) and 6 are explicit conflict or no-card notes so the parent does not publish invented numbers (ids 112, 113, 118, 126, 129, 240). The other 13 are listed below.
- `layoutNote`: 26 entries, each with a named source in the `source` field. No layout note was derived from stored style, difficulty or signature-hole fields alone.
- `flyoverUrl`: 0 added. No flyover or hole-film URL was verified in this pass, so none was invented. GolfSavers pages carry Play Video links that were not extracted.

## Method

- Audited all `courses-*.json` files first, then probed candidate URLs by HEAD request with curl, following up to 5 redirects, maximum 2 concurrent requests per host.
- Candidate sources: official website layout, scorecard, hole-by-hole and course paths; TheGrint, Hole19 and GolfCore course pages by slug variants (stored slug, directory slug, name slug, former names, combination routings for 27 and 36 hole courses); GolfPass scorecard-and-layout pages from stored directory URLs; GolfSavers layout images by filename variants; KimiGolf hole-by-hole pages found by search for a small number of courses.
- A generic directory page alone did not count as a hole map. Golfasian, GolfLux, 1golf.eu, AllSquare and LeadingCourses course pages checked in this pass had course facts or tee charts but no layout, so they were not used as `holeMapUrl`.
- Soft-404 controls: fake slugs on TheGrint, Hole19, GolfSavers, GolfCore, machair and AllSquare all returned clean 404s. For official websites, each base URL was first tested with a fake path; 28 bases returned 200 for the fake path and were skipped as soft-404 sites, including Blue Canyon, Mission Hills Phuket, Watermill and Aquella. Official hits were only accepted where the final URL path named a layout, scorecard, hole-by-hole or course page and was not the homepage.
- No host returned 429 in any phase, so no host had to be stopped. The 429 stop rule was armed in every probe script.
- Final verification: a fresh HEAD check ran over every unique hole-map URL in the merged set. 195 of 198 returned 200. Three official pages returned 404 in that check: Baan Suan layout, Mae Jo hole-by-hole and Phuket Golf Centre golf-course. On recheck, Mae Jo returned 200, so it is kept with an intermittent note in its source. Baan Suan and Phuket Golf Centre returned 404 again, so Baan Suan reverted to its verified GolfCore map page and Phuket Golf Centre was dropped to the not-found list. Every URL in the final file returned HEAD 200 in at least one check on 23 December 2026, and none redirected to a homepage.

## Caveats for integration

- GolfCore pages are real traced course-map pages, but their scorecard yardages can be placeholder. Wing 5, for example, showed every hole as par 4, 300 yards. GolfCore URLs are labelled as map pages in `source`; do not take scorecard numbers from GolfCore.
- Official website hits are labelled by path type. Most are strong layout, scorecard or hole-by-hole pages. Two need care: id 263 Sawang Resort is an official the-course page, and id 65 Diana Golf Club is an official scorecard page while the stored record describes a practice facility, so current course status should be checked before publishing.
- Duplicate and former-name records share one mapped page, and each affected entry says so in `source`: Alpine ids 30 and 163, Thanya ids 36 and 276, Pattavia Century ids 69, 180 and 237, Hermes ids 74 and 235 (235 is the former Parichat), King Naga ids 78 and 192 (192 is the former Great Lake), Chao Phraya ids 107 and 177, Srinakarin Dam ids 108 and 268, Phoenix Gold Bangkok ids 242 and 275, Royal Thai Fleet ids 256, 257 and 258 (one mapped page, no separate A, B and C routings).
- Id 142 North Hill uses a GolfCore slug with plural North Hills. It is treated as North Hill Golf Club, Chiang Mai, and flagged in `source` to verify identity before publishing.
- Combination routings: for 27 and 36 hole courses the linked page is one named combination, for example Burapha East, Blue Sapphire Canyon, Pattana Andreas and Brookei, Majestic Creek A and B. The `source` field names the routing where it matters and gives the other combination URL where one was verified.
- Scorecard conflicts are kept in the scorecard text rather than resolved by guessing. Back-tee lengths, par and even hole counts conflict by source for ids 118, 123, 125, 126, 129, 163, 240 and 243.

## Hole map not found: 23 courses

Real courses where no layout, GPS, mapped or scorecard page was found under current or former names:

- 174 Blue Star Golf Course: 18 holes, Kanchanaburi. Layout note added from GolfLux; no mapped page found.
- 228 Narai Hill Golf and Country Club: 27 holes, Lopburi. Layout note added; official site paths and directory slugs probed with no hit.
- 272 Sunrise Lagoon Hotel and Golf: 18 holes, Chachoengsao. No mapped page under hotel or country club names.
- 31 Dhupatemiya Golf Course: 18 holes, no website in data, generic directory listing only.
- 255 Royal Thai Army Sports Center (New Course): 18 holes, Facebook and generic directory only. The older Ramindra course, id 13, did get a GolfCore map.
- 259 Salaya Naval Golf Course: 18 holes, GolfLux listing only.
- 288 Ubonrat Golf Course: 18 holes, EGAT dam website only, no mapped page.
- 279 Thanarat Golf Club: 18 holes, Facebook only, no directory URL in data.
- 283 Thong Yai Golf Course: 18 holes, Facebook and a golfdd listing only.
- 230 Pak Chong Country Club: directory listing is under the former Seoul Siam Resort name; no mapped page found under either name, identity needs confirming first.
- 250 Rooks Korat Country Club Golf and Resort: same website and directory URL as Korat Country Club, id 210, which got a GolfCore map. The same map was not assigned here without proof the records are one course.

Thin, closed, false, range or identity-doubtful records:

- 161 ACDC Golf Course: 9 holes, playable false in data, one directory listing.
- 175 Bodindecha Golf Club: 9 holes in data, Facebook and 1golf listing only; one source claims 18 holes par 72 with no yardage, which conflicts with the stored military camp record and was not used.
- 284 Tiger Wing Golf Club: 9 holes, playable false, Facebook only.
- 286 Tungsong Golf Course: 9 holes, AllSquare listing with no par or yardage.
- 196 Iyara Golf Course: 18 holes, playable false, 1golf listing only.
- 119 Phurua Jaidee Golf: machair listing only, no par or yardage found.
- 126 Wiang Kho Sai Golf Course Phrae: sources conflict on 9 versus 18 holes; scorecard conflict note and layout note added, no mapped page.
- 156 Phuket Golf Centre: driving range and academy in data; the official golf-course path returned 404 on fresh HEAD checks.
- 227 NCR Golf and Resort: 18 holes, playable false, Facebook only.
- 240 Phutthalung Golf Club: sources conflict on 9 versus 18 holes, no yardage; scorecard conflict note added, no mapped page.
- 241 Praphasi Golf Club: 9 holes, listed as Prapasri by 1golf, no mapped page under either spelling.
- 278 Thai Muang Beach Golf: 18 holes, playable false; the Aquella successor course map was not assigned to this record.

## Scorecard not found or not applicable: 13 courses

No usable par or yardage card was found, and no numbers were invented:

- 175 Bodindecha Golf Club: conflicting 9 versus 18 hole claims, no yardage.
- 286 Tungsong Golf Course: 9 holes confirmed, no par or yardage published.
- 18 Royal Irrigation Dept. Golf Course: directory card shows par as unknown, no yardages. Official layout page and a layout note were added instead.
- 79 Mae Klong Dam Golf Course: obscure 9-hole dam course, playable false, no card found.
- 115 Triple Nut Par 3 Golf Course: par-3 and pitch-and-putt record, no hole card found.
- 119 Phurua Jaidee Golf: no par or yardage found.
- 127 Baan Suan Golf Course: 9-hole resort course, no par or yardage published.
- 128 Rattanarangsan Camp Golf Course: military course, generic listing with no par or yardage.
- 134 Happy Life Golf Center: map-database entry only, no holes, par or phone in data.
- 45 ESC Golf Driving Rang: driving range, 0 holes in data; scorecard not applicable. A GolfCore map page is included with its placeholder caveat.
- 65 Diana Golf Club: practice facility on current evidence; scorecard not applicable unless the club confirms a playable course. Official scorecard page included as the hole map with that caveat.
- 114 OZone: probable false or mis-tagged entry; scorecard not applicable. GolfCore map page included with its caveat.
- 156 Phuket Golf Centre: driving range, academy and footgolf; scorecard not applicable.
