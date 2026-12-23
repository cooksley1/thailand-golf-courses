#!/usr/bin/env python3
"""Source verified course-specific photos: Wikimedia Commons, Wikipedia, official site og/hero.
Resumable via cache files in enrich/. Never guesses: candidate must name the course
(or be geo-located on it with 'golf' in text and no rival course nearby), or come
from the course's own official website homepage/golf page.
"""
import json, glob, re, os, time, hashlib, html, sys, threading
from urllib.parse import urlparse, urljoin, unquote
import requests
from PIL import Image
from io import BytesIO
from html.parser import HTMLParser

BASE = os.path.expanduser('~/workspace/thailand-golf-site')
ENRICH = os.path.join(BASE, 'enrich')
UA = 'Mozilla/5.0 (compatible; ThailandGolfPhotoEnrich/1.0; photo sourcing for thailand-golf-site)'
STOP_HOSTS = set()  # hosts that returned 429 -> stop that host

def load_courses():
    courses = []
    for f in sorted(glob.glob(os.path.join(BASE, 'public/data/courses-*.json'))):
        courses += json.load(open(f))
    # playable first, nearest Bangkok (km) first
    courses.sort(key=lambda c: (not c['playable'], c['km'] if c['km'] is not None else 99999, c['name']))
    return courses

GENERIC = {'golf','club','course','country','resort','spa','hotel','and','the','of','at','thailand','thai',
 'sports','sport','center','centre','international','royal','army','air','force','naval','camp','fort',
 'mountain','lake','view','park','hill','hills','valley','river','green','forest','garden','city','grand',
 'new','old','east','west','north','south','links','estate','villa','beach','island','bay','point','star'}
def norm(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))
    s = unquote(s).lower()
    s = re.sub(r'[^a-z0-9]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()
def distinctive(name):
    toks = [t for t in norm(name).split() if t not in GENERIC and len(t) >= 3 and not t.isdigit()]
    return toks
def name_match(course, text):
    """Return score: 3=all distinctive tokens, 2=phrase-ish partial, 0=no."""
    t = ' ' + norm(text) + ' '
    toks = distinctive(course['name'])
    if not toks:
        return 0
    present = [tok for tok in toks if f' {tok} ' in t or tok in t.replace(' ', '')]
    if len(present) == len(toks):
        return 3
    if len(toks) >= 3 and len(present) >= len(toks) - 1 and len(present) >= 2:
        return 2
    return 0

class Fetcher:
    def __init__(self):
        self.local = threading.local()
        self.last = {}
        self.lock = threading.Lock()
    def get(self, url, timeout=25, stream=False, headers=None, min_gap=0.0):
        host = urlparse(url).netloc.lower()
        if host in STOP_HOSTS:
            raise RuntimeError(f'host stopped (429): {host}')
        if min_gap:
            with self.lock:
                wait = min_gap - (time.time() - self.last.get(host, 0))
                self.last[host] = time.time() + max(wait, 0)
            if wait > 0:
                time.sleep(wait)
        last_err = None
        for attempt in range(2):
            try:
                sess = getattr(self.local, 's', None)
                if sess is None:
                    sess = requests.Session(); sess.headers['User-Agent'] = UA
                    self.local.s = sess
                r = sess.get(url, timeout=timeout, stream=stream, headers=headers or {}, allow_redirects=True)
                self.last[host] = time.time()
                if r.status_code == 429:
                    STOP_HOSTS.add(host)
                    raise RuntimeError(f'429 from {host}; host stopped')
                return r
            except RuntimeError:
                raise
            except Exception as e:
                last_err = e
                time.sleep(1.0 * (attempt + 1))
        raise last_err

F = Fetcher()

def strip_html(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()

def commons_api(params):
    p = dict(action='query', format='json', formatversion=2, **params)
    r = F.get('https://commons.wikimedia.org/w/api.php', timeout=30, min_gap=0.25,
              headers={'Accept': 'application/json'})
    # requests params via manual url to keep Fetcher simple
    return r

def api_json(base, params):
    from urllib.parse import urlencode
    url = base + '?' + urlencode(params)
    r = F.get(url, timeout=30, min_gap=0.25)
    r.raise_for_status()
    return r.json()

II = dict(prop='imageinfo', iiprop='url|size|mime|extmetadata', iiurlwidth=1280)

def commons_candidates(course):
    """Name search + geosearch. Returns list of candidate dicts with evidence."""
    out, seen = [], set()
    queries = []
    name = course['name']
    toks = distinctive(name) or [t for t in norm(name).split() if len(t)>=3]
    if toks:
        queries.append(('name-tokens', dict(generator='search',
                        gsrsearch=' '.join(toks) + ' golf Thailand filetype:bitmap',
                        gsrnamespace=6, gsrlimit=15, **II)))
    if course.get('lat') and course.get('lng'):
        queries.append(('geo', dict(generator='geosearch',
                        ggscoord=f"{course['lat']}|{course['lng']}", ggsradius=2000,
                        ggsnamespace=6, ggslimit=20, **II)))
    for kind, params in queries:
        try:
            d = api_json('https://commons.wikimedia.org/w/api.php',
                         dict(action='query', format='json', formatversion=2, **params))
        except Exception as e:
            out.append({'error': f'{kind}: {e}'})
            continue
        for pg in d.get('query', {}).get('pages', []):
            title = pg.get('title', '')
            if title in seen:
                continue
            seen.add(title)
            ii = (pg.get('imageinfo') or [{}])[0]
            if not ii.get('url'):
                continue
            em = ii.get('extmetadata') or {}
            def emv(k):
                return strip_html((em.get(k) or {}).get('value', ''))
            desc = emv('ImageDescription')
            cats = emv('Categories')
            text = f"{title} {desc} {cats}"
            coord = (pg.get('coordinates') or [{}])[0]
            out.append({
                'via': kind, 'title': title, 'url': ii.get('thumburl') or ii['url'],
                'origUrl': ii['url'], 'width': ii.get('thumbwidth') or ii.get('width'),
                'height': ii.get('thumbheight') or ii.get('height'),
                'origWidth': ii.get('width'), 'origHeight': ii.get('height'),
                'mime': ii.get('mime'), 'desc': desc[:400], 'categories': cats[:300],
                'licence': emv('LicenseShortName'), 'credit': emv('Artist')[:200],
                'descUrl': ii.get('descriptionurl'),
                'match': name_match(course, text),
                'golfWord': 'golf' in norm(text),
                'distM': coord.get('dist'),
            })
    return out

def pick_commons(course, cands, all_courses):
    bad = re.compile(r'\b(map|logo|scorecard|diagram|sign|plaque|aerial|satellite|flag|crest|emblem)\b', re.I)
    scored = []
    # nearest other course distance (km, rough)
    def dist_km(a, b):
        if not (a.get('lat') and b.get('lat')):
            return 9999
        import math
        R = 6371
        p1, p2 = math.radians(a['lat']), math.radians(b['lat'])
        dp = math.radians(b['lat'] - a['lat']); dl = math.radians(b['lng'] - a['lng'])
        h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
        return 2 * R * math.asin(math.sqrt(h))
    rival = min((dist_km(course, o) for o in all_courses if o['id'] != course['id']), default=9999)
    for c in cands:
        if 'error' in c or not c.get('url'):
            continue
        if c.get('mime') not in ('image/jpeg', 'image/png', 'image/webp'):
            continue
        w, h = c.get('origWidth') or 0, c.get('origHeight') or 0
        if w < 700 or w <= h:  # landscape, decent size
            continue
        if bad.search(c['title']):
            continue
        if not c.get('licence'):
            continue
        score = None; evidence = None
        if c['match'] == 3 and c['golfWord']:
            score = 100; evidence = 'Commons title/description names the course and golf'
        elif c['match'] == 2 and c['golfWord']:
            score = 80; evidence = 'Commons title/description names most of course name + golf'
        elif c['via'] == 'geo' and c['golfWord'] and (c.get('distM') is not None and c['distM'] <= 1200) and rival > 4:
            score = 60; evidence = f"Commons photo geo-located {c['distM']}m from course coords, text mentions golf, nearest other course {rival:.1f}km"
        if score is None:
            continue
        score += min(w, 3000) / 1000.0
        if c['via'] == 'geo':
            score += 2
        scored.append((score, c, evidence))
    if not scored:
        return None
    scored.sort(key=lambda x: -x[0])
    _, c, evidence = scored[0]
    return {'photo': c['url'], 'photoSource': c['descUrl'] or 'Wikimedia Commons',
            'photoCredit': c['credit'] or 'Wikimedia Commons contributor',
            'photoLicence': c['licence'], '_evidence': evidence, '_title': c['title'],
            '_w': c['origWidth'], '_h': c['origHeight'], '_kind': 'wikimedia'}

def wikipedia_candidate(course):
    """Search en.wikipedia for the course article; take pageimage if title matches and licence is free."""
    try:
        d = api_json('https://en.wikipedia.org/w/api.php', dict(
            action='query', format='json', formatversion=2, generator='search',
            gsrsearch=f"{course['name']} golf Thailand", gsrlimit=5,
            prop='pageimages|extracts', piprop='original|name', exintro=1, explaintext=1, exchars=600))
    except Exception as e:
        return None, f'wikipedia error: {e}'
    for pg in d.get('query', {}).get('pages', []):
        title = pg.get('title', '')
        if name_match(course, title + ' ' + (pg.get('extract') or '')) < 3:
            continue
        if 'golf' not in norm(title + ' ' + (pg.get('extract') or '')):
            continue
        orig = (pg.get('original') or {}).get('source')
        imgname = pg.get('pageimage')
        if not orig or not imgname:
            continue
        if (pg.get('original') or {}).get('width', 0) <= (pg.get('original') or {}).get('height', 0):
            continue
        # licence check via Commons
        try:
            cd = api_json('https://commons.wikimedia.org/w/api.php', dict(
                action='query', format='json', formatversion=2,
                titles='File:' + imgname, **II))
            pages = cd.get('query', {}).get('pages', [])
            ii = (pages[0].get('imageinfo') or [{}])[0] if pages else {}
        except Exception:
            ii = {}
        if not ii.get('url'):
            return None, f'wikipedia image {imgname} not on Commons (likely non-free), skipped'
        em = ii.get('extmetadata') or {}
        lic = strip_html((em.get('LicenseShortName') or {}).get('value', ''))
        credit = strip_html((em.get('Artist') or {}).get('value', ''))[:200]
        if not lic or 'fair' in lic.lower():
            return None, f'wikipedia image licence not free: {lic}'
        return {'photo': ii.get('thumburl') or ii['url'],
                'photoSource': f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}",
                'photoCredit': credit or 'Wikimedia Commons contributor',
                'photoLicence': lic, '_evidence': f'Wikipedia article "{title}" lead image',
                '_title': imgname, '_w': ii.get('width'), '_h': ii.get('height'),
                '_kind': 'wikipedia'}, None
    return None, None

# ---------- official website ----------
class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.metas = []; self.imgs = []; self.links = []; self.anchors = []; self.styles = []
        self._in_style = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            self.metas.append(a)
        elif tag == 'img':
            self.imgs.append(a)
        elif tag == 'link':
            self.links.append(a)
        elif tag == 'a' and a.get('href'):
            self.anchors.append((a['href'], ''))
        elif tag == 'style':
            self._in_style = True
        if a.get('style'):
            self.styles.append(a['style'])
    def handle_endtag(self, tag):
        if tag == 'style':
            self._in_style = False
    def handle_data(self, data):
        if self._in_style:
            self.styles.append(data)

BAD_IMG = re.compile(r'(logo|icon|favicon|avatar|sprite|payment|visa|mastercard|paypal|app[-_]?store|google[-_]?play|'
                     r'facebook|instagram|twitter|youtube|line[-_]|qr[-_]?code|qrcode|flag[-_]|lang|partner|sponsor|'
                     r'placeholder|loading|spinner|blank|map[-_]|marker|pin\.|badge|award|certificate|banner[-_]?ad)', re.I)
STOCK = ('unsplash', 'pexels', 'shutterstock', 'istockphoto', 'gettyimages', 'dreamstime', '123rf', 'alamy')
GOOD_HINT = re.compile(r'(golf|course|hole|fairway|green|clubhouse|hero|banner|slide|gallery|home|main|cover|'
                       r'landscape|view|resort|club)', re.I)

def page_candidates(html_text, base_url):
    p = PageParser()
    try:
        p.feed(html_text[:600000])
    except Exception:
        pass
    cands = []  # (score, url, how)
    def add(url, score, how):
        if not url or url.startswith('data:'):
            return
        url = url.strip().strip('"\'')
        if not url:
            return
        full = urljoin(base_url, url)
        if urlparse(full).scheme not in ('http', 'https'):
            return
        low = full.lower()
        if any(s in low for s in STOCK):
            return
        if re.search(r'\.(svg|gif|ico)(\?|$)', low):
            return
        if BAD_IMG.search(low):
            score -= 60
        if GOOD_HINT.search(low):
            score += 10
        cands.append((score, full, how))
        # WordPress thumbnail -> original full-size variant
        m = re.search(r'-(\d{2,4})x(\d{2,4})(\.(?:jpg|jpeg|png|webp))(\?[^/]*)?$', full, re.I)
        if m:
            orig = full[:m.start()] + m.group(3)
            cands.append((score + 6, orig, how + ' (WP original)'))
    for m in p.metas:
        key = (m.get('property') or m.get('name') or '').lower()
        if key in ('og:image', 'og:image:url', 'og:image:secure_url'):
            add(m.get('content'), 100, 'og:image')
        elif key in ('twitter:image', 'twitter:image:src'):
            add(m.get('content'), 90, 'twitter:image')
    for l in p.links:
        rel = (l.get('rel') or '').lower()
        if 'image_src' in rel:
            add(l.get('href'), 85, 'image_src')
        elif rel == 'preload' and (l.get('as') or '').lower() == 'image':
            add(l.get('href'), 70, 'preload image')
    # JSON-LD / any "image":"..." in raw html
    for m in re.finditer(r'"image"\s*:\s*"(https?://[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"', html_text[:600000], re.I):
        add(m.group(1).replace('\\/', '/'), 80, 'json-ld image')
    for st in p.styles:
        for m in re.finditer(r'background(?:-image)?\s*:[^;}]*url\(([^)]+)\)', st, re.I):
            add(m.group(1), 65, 'css background')
    for i, im in enumerate(p.imgs):
        src = im.get('src') or im.get('data-src') or im.get('data-lazy-src') or im.get('data-original')
        # largest srcset entry
        ss = im.get('srcset') or im.get('data-srcset')
        if ss:
            entries = []
            for part in ss.split(','):
                bits = part.strip().split()
                if bits:
                    w = 0
                    if len(bits) > 1 and bits[1].endswith('w'):
                        try: w = int(bits[1][:-1])
                        except Exception: pass
                    entries.append((w, bits[0]))
            if entries:
                entries.sort()
                src = entries[-1][1]
        score = 50 - min(i, 20)  # earlier = more hero-like
        alt = (im.get('alt') or '') + ' ' + (im.get('class') or '') + ' ' + (im.get('id') or '')
        if GOOD_HINT.search(alt):
            score += 12
        if BAD_IMG.search(alt):
            score -= 60
        try:
            wattr = int(re.sub(r'\D', '', im.get('width') or '') or 0)
            if wattr and wattr < 300:
                score -= 40
        except Exception:
            pass
        add(src, score, 'img')
    for m in re.finditer(r'(?:https?:)?//[^\s"\'()<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"\'()<>]*)?', html_text[:600000], re.I):
        u = m.group(0)
        if u.startswith('//'):
            u = urlparse(base_url).scheme + ':' + u
        add(u, 42, 'raw html image url')
    for m in re.finditer(r'["\']((?:/|\./|\.\./)[^\s"\'()<>]+\.(?:jpg|jpeg|png|webp)(?:\?[^\s"\'()<>]*)?)["\']', html_text[:600000], re.I):
        add(m.group(1), 42, 'raw html image url')
    # dedupe keep best score
    best = {}
    for score, url, how in cands:
        if url not in best or score > best[url][0]:
            best[url] = (score, how)
    return sorted([(s, u, h) for u, (s, h) in best.items()], key=lambda x: -x[0]), p.anchors

def verify_image(url):
    """GET range, check 200 + image content-type + dimensions. Returns dict or error str."""
    try:
        r = F.get(url, timeout=20, stream=True, headers={'Range': 'bytes=0-262143', 'Accept': 'image/*'})
        if r.status_code in (400, 403, 405, 415, 416):
            r.close()
            r = F.get(url, timeout=20, stream=True, headers={'Accept': 'image/*'})
    except Exception as e:
        return None, f'fetch error: {e}'
    try:
        if r.status_code not in (200, 206):
            return None, f'HTTP {r.status_code}'
        ct = (r.headers.get('Content-Type') or '').split(';')[0].strip().lower()
        data = b''
        for chunk in r.iter_content(65536):
            data += chunk
            if len(data) >= 1500000:
                break
        if not ct.startswith('image/'):
            # some servers mislabel; sniff with PIL
            try:
                im = Image.open(BytesIO(data)); im.verify()
            except Exception:
                return None, f'content-type {ct or "none"}, not an image'
        try:
            im = Image.open(BytesIO(data))
            w, h, fmt = im.size[0], im.size[1], im.format
        except Exception:
            # truncated jpeg header may still parse size via Image.open before load; if not, fail
            return None, 'could not parse image dimensions'
        return {'status': r.status_code, 'contentType': ct, 'width': w, 'height': h,
                'format': fmt, 'finalUrl': r.url,
                'hash': hashlib.sha256(data[:262144]).hexdigest()[:16],
                'bytesSampled': len(data)}, None
    finally:
        r.close()

def official_candidate(course, log):
    site = course.get('website')
    if not site:
        return None, 'no website in data'
    host = urlparse(site).netloc.lower()
    if any(x in host for x in ('facebook.com', 'instagram.com', 'line.me', 'youtube.com', 'tiktok.com')):
        return None, f'website is social only ({host}), not scraped'
    pages_to_try = [site]
    _u = urlparse(site)
    _alt_scheme = ('http' if _u.scheme == 'https' else 'https') + '://' + _u.netloc + (_u.path or '/')
    _host = _u.netloc[4:] if _u.netloc.lower().startswith('www.') else 'www.' + _u.netloc
    _alt_host = _u.scheme + '://' + _host + (_u.path or '/')
    pages_to_try += [x for x in (_alt_scheme, _alt_host) if x != site]
    tried = set()
    best = None
    for round_no in range(2):
        for page_url in list(pages_to_try):
            if page_url in tried:
                continue
            if round_no == 0 and best is not None and best['_score'] >= 80:
                break
            if round_no == 0 and tried and page_url in (_alt_scheme, _alt_host) and best is not None:
                continue  # primary worked, skip variants
            tried.add(page_url)
            try:
                r = F.get(page_url, timeout=25)
            except Exception as e:
                log.append(f'{page_url}: {e}')
                continue
            if r.status_code != 200:
                log.append(f'{page_url}: HTTP {r.status_code}')
                continue
            final = r.url
            ct = (r.headers.get('Content-Type') or '').lower()
            if 'html' not in ct and 'text' not in ct:
                log.append(f'{page_url}: content-type {ct}')
                continue
            text = r.text
            cands, anchors = page_candidates(text, final)
            log.append(f'{final}: {len(cands)} image candidates')
            for score, url, how in cands[:14]:
                if score < 20:
                    continue
                mh = re.search(r'-(\d{2,4})x(\d{2,4})\.(?:jpg|jpeg|png|webp)(\?|$)', url, re.I)
                if mh and int(mh.group(1)) < 600:
                    continue  # thumbnail; its WP-original variant is also a candidate
                info, err = verify_image(url)
                if err:
                    log.append(f'  reject {how} {url[:120]}: {err}')
                    continue
                if info['width'] < 600 or info['height'] < 300 or info['width'] < 0.85 * info['height']:
                    log.append(f"  reject {how} {url[:120]}: {info['width']}x{info['height']} too small/portrait")
                    continue
                if info['width'] > info['height']:
                    score += 5  # prefer landscape
                cand = {'photo': info['finalUrl'], 'photoSource': final,
                        'photoCredit': f"{course['name']} official website",
                        'photoLicence': 'Official website image (hotlinked, rights reserved by owner)',
                        '_evidence': f'{how} on official website {final}',
                        '_title': url, '_w': info['width'], '_h': info['height'],
                        '_kind': 'official', '_score': score, '_hash': info['hash'],
                        '_contentType': info['contentType']}
                if best is None or score > best['_score']:
                    best = cand
                if score >= 90:  # og/twitter good enough
                    return best, None
            # queue a golf/gallery subpage for round 2 if nothing strong yet
            if round_no == 0 and (best is None or best['_score'] < 80):
                for href, _ in anchors:
                    full = urljoin(final, href)
                    if urlparse(full).netloc.lower() != urlparse(final).netloc.lower():
                        continue
                    if re.search(r'/(golf|course|gallery|hole)', urlparse(full).path, re.I):
                        if full not in pages_to_try:
                            pages_to_try.append(full)
                        break
        if best is not None and best['_score'] >= 80:
            break
    if best:
        return best, None
    return None, 'official site yielded no verified landscape image >=600w'

def process(course, phase, all_courses):
    cid = str(course['id'])
    log, reasons, result = [], [], None
    if phase in ('commons', 'all'):
        cands = commons_candidates(course)
        errs = [c['error'] for c in cands if 'error' in c]
        if errs:
            log.append('commons errors: ' + '; '.join(errs))
        pick = pick_commons(course, cands, all_courses)
        if pick:
            info, err = verify_image(pick['photo'])
            if info and info['width'] > info['height']:
                pick['_hash'] = info['hash']; pick['_contentType'] = info['contentType']
                result = pick
            else:
                reasons.append(f"commons pick failed verify: {err or info}")
        else:
            reasons.append('no course-specific Wikimedia Commons image found (name+geo search)')
        commons_cands = [c for c in cands if 'error' not in c][:40]
    else:
        commons_cands = []
    if phase in ('wiki', 'all') and not result:
        pick, err = wikipedia_candidate(course)
        if pick:
            info, verr = verify_image(pick['photo'])
            if info and info['width'] > info['height']:
                pick['_hash'] = info['hash']; pick['_contentType'] = info['contentType']
                result = pick
            else:
                reasons.append(f'wikipedia pick failed verify: {verr}')
        elif err:
            reasons.append(err)
        else:
            reasons.append('no matching Wikipedia article image')
    if phase in ('official', 'all', 'retry-official') and not result:
        pick, err = official_candidate(course, log)
        if pick:
            result = pick
        elif err:
            reasons.append(err)
    return cid, {'name': course['name'], 'playable': course['playable'], 'km': course['km'],
                 'result': result, 'reasons': reasons, 'log': log[-30:],
                 'commonsCandidates': commons_cands, 'done_' + phase: True}

def main():
    from concurrent.futures import ThreadPoolExecutor, as_completed
    phase = sys.argv[1] if len(sys.argv) > 1 else 'all'
    all_courses = load_courses()
    courses = all_courses
    if len(sys.argv) > 2 and sys.argv[2] != 'all':
        courses = courses[:int(sys.argv[2])]
    workers = int(sys.argv[3]) if len(sys.argv) > 3 else 8
    cache_path = os.path.join(ENRICH, 'cache.json')
    cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
    todo = []
    for course in courses:
        entry = cache.get(str(course['id']), {})
        if phase == 'retry-official':
            if not entry.get('result'):
                todo.append(course)
        elif not entry.get('done_' + phase):
            todo.append(course)
    print(f'phase={phase} todo={len(todo)} workers={workers}', flush=True)
    lock = threading.Lock()
    done = 0
    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(process, c, phase, all_courses): c for c in todo}
        for fut in as_completed(futs):
            course = futs[fut]
            try:
                cid, entry = fut.result()
            except Exception as e:
                cid = str(course['id'])
                entry = {'name': course['name'], 'playable': course['playable'], 'km': course['km'],
                         'result': None, 'reasons': [f'worker error: {e}'], 'log': [],
                         'done_' + phase: True}
            with lock:
                old = cache.get(cid, {})
                if phase == 'retry-official' and old:
                    # keep earlier reasons, append retry outcome
                    entry['reasons'] = old.get('reasons', []) + entry['reasons']
                    entry['commonsCandidates'] = old.get('commonsCandidates', [])
                    entry['done_all'] = old.get('done_all', True)
                cache[cid] = entry
                with open(cache_path, 'w') as fh:
                    json.dump(cache, fh, indent=1)
                done += 1
                r = entry.get('result')
                print(f"[{done}/{len(todo)}] id={cid} {course['name'][:45]} -> "
                      f"{r['_kind'] if r else 'NONE'}", flush=True)
    print('STOP_HOSTS', STOP_HOSTS)

if __name__ == '__main__':
    main()
