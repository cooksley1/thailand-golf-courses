#!/usr/bin/env python3
"""Dedupe, final-verify, and write photos.json + photos-summary.md from cache.json."""
import json, os, collections, re, time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
import requests

BASE = os.path.expanduser('~/workspace/thailand-golf-site')
ENRICH = os.path.join(BASE, 'enrich')
UA = 'ThailandGolfPhotoEnrich/1.0 (photo sourcing for thailand-golf-site)'
STOP = set()

def head_check(url):
    host = urlparse(url).netloc.lower()
    if host in STOP:
        return url, None, 'host stopped after 429'
    s = requests.Session(); s.headers['User-Agent'] = UA
    try:
        r = s.head(url, timeout=20, allow_redirects=True)
        if r.status_code == 429:
            STOP.add(host); return url, 429, '429, host stopped'
        ct = (r.headers.get('Content-Type') or '').lower()
        if r.status_code == 200 and ct.startswith('image/'):
            return url, 200, ct
        # fall back to range GET (some hosts reject HEAD / mislabel)
        r2 = s.get(url, timeout=20, stream=True, headers={'Range': 'bytes=0-1023'})
        ct2 = (r2.headers.get('Content-Type') or '').lower()
        code = r2.status_code
        r2.close()
        if code == 429:
            STOP.add(host)
        return url, code, f'HEAD {r.status_code} {ct}; range GET {code} {ct2}'
    except Exception as e:
        return url, None, str(e)[:160]

def main():
    cache = json.load(open(os.path.join(ENRICH, 'cache.json')))
    import glob
    courses = []
    for f in sorted(glob.glob(os.path.join(BASE, 'public/data/courses-*.json'))):
        courses += json.load(open(f))
    by_id = {str(c['id']): c for c in courses}

    results = {}
    reasons = {}
    for cid, entry in cache.items():
        if entry.get('result'):
            results[cid] = dict(entry['result'])
        reasons[cid] = entry.get('reasons', [])

    # --- dedupe: same photo URL or same sampled hash across distinct courses ---
    # Shared resort/group homepage images are not proven course-specific for each.
    removed = []
    for keyfn, label in [(lambda r: r['photo'], 'same URL'),
                         (lambda r: r.get('_hash'), 'same image bytes (sampled hash)')]:
        groups = collections.defaultdict(list)
        for cid, r in results.items():
            k = keyfn(r)
            if k:
                groups[k].append(cid)
        for k, cids in groups.items():
            if len(cids) < 2:
                continue
            # keep a course only if its distinctive name tokens appear in the image URL/title
            keep = []
            for cid in cids:
                name = by_id[cid]['name'].lower()
                toks = [t for t in re.split(r'[^a-z0-9]+', name)
                        if len(t) >= 4 and t not in ('golf', 'club', 'course', 'country', 'resort', 'thailand')]
                hay = (results[cid]['photo'] + ' ' + str(results[cid].get('_title', ''))).lower().replace('-', '').replace('_', '')
                if toks and all(t in hay for t in toks):
                    keep.append(cid)
            drop = cids if len(keep) != 1 else [c for c in cids if c != keep[0]]
            for cid in drop:
                if cid in results:
                    removed.append((cid, by_id[cid]['name'], label,
                                    ', '.join(by_id[c]['name'] for c in cids)))
                    reasons.setdefault(cid, []).append(
                        f'shared image removed: {label} also used for '
                        + ', '.join(by_id[c]['name'] for c in cids if c != cid)
                        + '; not proven course-specific')
                    del results[cid]

    # --- final verification of every surviving URL ---
    urls = sorted({r['photo'] for r in results.values()})
    checks = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for url, code, note in ex.map(head_check, urls):
            checks[url] = (code, note)
    failed = []
    for cid in list(results):
        code, note = checks[results[cid]['photo']]
        if code not in (200, 206):
            failed.append((cid, by_id[cid]['name'], results[cid]['photo'], code, note))
            reasons.setdefault(cid, []).append(f'final verification failed: HTTP {code} ({note})')
            del results[cid]

    # --- write photos.json: every course id, null + reason when not proven ---
    out = {}
    for c in sorted(courses, key=lambda c: c['id']):
        cid = str(c['id'])
        if cid in results:
            r = results[cid]
            out[cid] = {'photo': r['photo'], 'photoSource': r['photoSource'],
                        'photoCredit': r['photoCredit'], 'photoLicence': r['photoLicence']}
        else:
            rs = reasons.get(cid) or ['not processed']
            out[cid] = {'photo': None, 'photoSource': None, 'photoCredit': None,
                        'photoLicence': None, 'reason': '; '.join(rs)}
    with open(os.path.join(ENRICH, 'photos.json'), 'w') as fh:
        json.dump(out, fh, indent=1, ensure_ascii=False)

    # --- summary ---
    playable = [c for c in courses if c['playable']]
    found = [c for c in courses if str(c['id']) in results]
    found_p = [c for c in playable if str(c['id']) in results]
    by_kind = collections.Counter(results[str(c['id'])]['_kind'] for c in found)
    by_kind_p = collections.Counter(results[str(c['id'])]['_kind'] for c in found_p)
    not_found = [c for c in courses if str(c['id']) not in results]
    not_found.sort(key=lambda c: (not c['playable'], c['km'] if c['km'] is not None else 99999))
    lines = []
    lines.append('# Course photos: summary')
    lines.append('')
    lines.append(f"Date: 2026-12-23. Courses: {len(courses)} total, {len(playable)} playable.")
    lines.append('')
    lines.append('## Counts')
    lines.append('')
    lines.append(f"- Photo found and verified: **{len(found)} / {len(courses)}** overall; "
                 f"**{len(found_p)} / {len(playable)} playable**.")
    lines.append(f"- Not found (photo left null): {len(not_found)} "
                 f"({sum(1 for c in not_found if c['playable'])} playable, "
                 f"{sum(1 for c in not_found if not c['playable'])} not playable).")
    lines.append('')
    lines.append('By source (all / playable):')
    lines.append('')
    for kind in ('wikimedia', 'wikipedia', 'official'):
        lines.append(f"- {kind}: {by_kind.get(kind,0)} / {by_kind_p.get(kind,0)}")
    lines.append('')
    lines.append('## Method and rules applied')
    lines.append('')
    lines.append('- Order: playable first, nearest Bangkok (km) first, then the rest.')
    lines.append('- Wikimedia Commons: name search (exact name, then distinctive tokens + golf Thailand) '
                 'and geosearch within 2 km of lat/lng. Accepted only if title/description/categories '
                 'name the course (all distinctive name tokens), or the photo is geo-located within '
                 '1.2 km, mentions golf, and no other course is within 4 km. Landscape, at least 700 px '
                 'wide, licence and credit recorded from Commons extmetadata.')
    lines.append('- Wikipedia: article title/extract must name the course and golf; lead image accepted '
                 'only if it is on Commons with a free licence (non-free/fair-use skipped).')
    lines.append('- Official website (website field only; Facebook/social-only sites not scraped): '
                 'og:image / twitter:image / JSON-LD / hero img / CSS background from the homepage, '
                 'then a golf/course/gallery subpage if needed. Logo/icon/payment/social/stock-host '
                 'images rejected. Licence recorded as rights-reserved hotlink: the image stays on '
                 "the owner's server, credit names the course official website.")
    lines.append('- Every accepted URL was fetched (range GET) and checked: HTTP 200/206, image '
                 'content, landscape, at least 600 px wide (700 px for Commons). A final HEAD/range '
                 're-check of every URL in photos.json was run at finalisation; failures were '
                 'removed and listed below. Any host returning 429 was stopped for that host.')
    lines.append(f'- Shared-image guard: {len(removed)} assignment(s) removed where the same image '
                 'URL/bytes served multiple distinct courses (shared resort/group homepage), '
                 'unless the filename itself named that one course.')
    lines.append('- No generic or other-course image was used. Anything not proven course-specific '
                 'is null with a reason in photos.json.')
    lines.append('')
    if removed:
        lines.append('## Removed as shared / not proven course-specific')
        lines.append('')
        for cid, name, label, group in removed:
            lines.append(f'- {name} (id {cid}): {label}; group: {group}')
        lines.append('')
    if failed:
        lines.append('## Removed at final verification')
        lines.append('')
        for cid, name, url, code, note in failed:
            lines.append(f'- {name} (id {cid}): HTTP {code} {note} {url}')
        lines.append('')
    lines.append('## Not found')
    lines.append('')
    lines.append('Playable first, nearest Bangkok first. Reason is the short version; '
                 'full reasons are in photos.json.')
    lines.append('')
    for c in not_found:
        cid = str(c['id'])
        rs = reasons.get(cid) or ['not processed']
        short = rs[-1]
        lines.append(f"- {c['name']} (id {cid}, {'playable' if c['playable'] else 'not playable'}, "
                     f"{c['km'] if c['km'] is not None else '?'} km, {c.get('province') or '?'}): {short}")
    lines.append('')
    lines.append('## Caveats for integration')
    lines.append('')
    lines.append('- Official-website images are hotlinks to the owner server. They can move, '
                 'block hotlinking later, or be replaced by the owner. Rights stay with the owner; '
                 'display the credit. Commons/Wikipedia images carry their stated free licence and credit.')
    lines.append('- An official homepage hero/og image is treated as course-specific because the '
                 'course itself publishes it as its lead image; it was not visually inspected '
                 'hole-by-hole. Shared group images were removed by the duplicate guard.')
    lines.append('- Facebook-only and no-website courses could only be sourced from '
                 'Commons/Wikipedia under the allowed sources, which is why most of those are null.')
    with open(os.path.join(ENRICH, 'photos-summary.md'), 'w') as fh:
        fh.write('\n'.join(lines) + '\n')
    print(f"found {len(found)}/{len(courses)} playable {len(found_p)}/{len(playable)} "
          f"kinds {dict(by_kind)} removed-shared {len(removed)} failed-verify {len(failed)} "
          f"stop-hosts {sorted(STOP)}")

if __name__ == '__main__':
    main()
