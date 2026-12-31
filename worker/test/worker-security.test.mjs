// Security regression tests for public/_worker.js (audit hardening).
// Run: node --test worker/test/worker-security.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../public/_worker.js';

// In-memory D1 stand-in. It honours the SQL it is given: the join update
// only respects spots>0 when the statement actually says so, so dropping
// that clause from the worker fails these tests.
class FakeDb {
  constructor() {
    this.rate = new Map();
    this.posts = [];
    this.rounds = new Map();
    this.priceChecks = [];
    this.research = [];
    this.failRateLimit = false;
    this.failPostsSelect = false;
    this.failPostsInsert = false;
  }
  prepare(sql) {
    const db = this;
    let args = [];
    const stmt = {
      bind(...a) { args = a; return stmt; },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          if (db.failRateLimit) throw new Error('rate store down: secret detail');
          db.rate.set(args[0], (db.rate.get(args[0]) || 0) + 1);
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO posts')) {
          if (db.failPostsInsert) throw new Error('insert blew up: secret detail');
          db.posts.push({ name: args[0], title: args[1], body: args[2] });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO rounds')) {
          const id = db.rounds.size + 1;
          db.rounds.set(id, { id, spots: args[4] });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('UPDATE rounds')) {
          const round = db.rounds.get(args[0]);
          if (!round) return { meta: { changes: 0 } };
          if (sql.includes('spots>0')) {
            if (round.spots <= 0) return { meta: { changes: 0 } };
            round.spots -= 1;
          } else {
            round.spots = Math.max(round.spots - 1, 0);
          }
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO price_checks')) {
          db.priceChecks.push({ cache_key: args[0], course_id: args[1], result: args[2] });
          return { meta: { changes: 1 } };
        }
        if (sql.includes('INSERT INTO research')) {
          db.research.push({ course_id: args[0], result: args[1] });
          return { meta: { changes: 1 } };
        }
        throw new Error('unexpected SQL: ' + sql);
      },
      async first() {
        if (sql.includes('SELECT n FROM rate_limits')) {
          const n = db.rate.get(args[0]);
          return n == null ? null : { n };
        }
        if (sql.includes('FROM price_checks')) {
          const hit = [...db.priceChecks].reverse().find((r) => r.cache_key === args[0]);
          return hit ? { result: hit.result, created_at: new Date().toISOString() } : null;
        }
        throw new Error('unexpected SQL: ' + sql);
      },
      async all() {
        if (sql.includes('FROM posts')) {
          if (db.failPostsSelect) throw new Error('select blew up: secret detail');
          return { results: db.posts };
        }
        if (sql.includes('FROM rounds')) return { results: [...db.rounds.values()] };
        throw new Error('unexpected SQL: ' + sql);
      },
    };
    return stmt;
  }
}

let ipCounter = 0;
function env(db = new FakeDb()) {
  return { DB: db, ASSETS: { fetch: async () => new Response('asset') } };
}
async function post(e, path, body, ip) {
  const req = new Request('https://golf.example' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip || `198.51.100.${++ipCounter}` },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const res = await worker.fetch(req, e);
  return { status: res.status, body: await res.json() };
}
function stubFetch(handler) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, opts) => { calls.push(String(url)); return handler(String(url), opts); };
  return { calls, restore() { globalThis.fetch = original; } };
}
const html = (text, init = {}) => new Response(text, {
  status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, ...init,
});

test('SSRF: private, credentialled, odd-port and non-https source URLs are never fetched', async () => {
  const blocked = [
    'https://127.0.0.1/admin', 'https://10.0.0.5/', 'https://192.168.1.1/',
    'https://172.16.0.9/', 'https://172.31.255.1/', 'https://169.254.169.254/latest/meta-data/',
    'https://0.0.0.0/', 'https://100.64.0.1/', 'https://198.18.0.1/',
    'https://[::1]/', 'https://[::]/', 'https://[::ffff:127.0.0.1]/',
    'https://[fe80::1]/', 'https://[fd00::1]/', 'https://[ff02::1]/',
    'https://localhost/', 'https://sub.localhost/', 'https://printer.local/',
    'https://db.internal/', 'https://intranet/', 'https://2130706433/',
    'https://0x7f000001/', 'https://0177.0.0.1/',
    'https://user:pass@example.com/', 'https://example.com:8443/',
    'http://example.com/',
  ];
  const stub = stubFetch(async () => html('THB 2,500'));
  try {
    for (const url of blocked) {
      const r = await post(env(), '/api/research', { courseId: 1, website: url });
      assert.equal(r.status, 200, url);
      assert.deepEqual(r.body.findings, {}, url);
    }
    assert.deepEqual(stub.calls, [], 'no blocked URL may be fetched');
    // Explicit default port and a normal public host still work.
    const ok = await post(env(), '/api/research', { courseId: 1, website: 'https://example.com:443/golf' });
    assert.equal(ok.body.status, 'Research checked live');
    assert.deepEqual(stub.calls, ['https://example.com/golf']);
  } finally { stub.restore(); }
});

test('SSRF: redirects are re-validated hop by hop and capped', async () => {
  const stub = stubFetch(async (url) => {
    if (url === 'https://example.com/to-metadata') {
      return new Response(null, { status: 302, headers: { location: 'https://169.254.169.254/latest/' } });
    }
    if (url === 'https://example.com/to-private') {
      return new Response(null, { status: 301, headers: { location: '//10.0.0.5/x' } });
    }
    if (url === 'https://example.com/to-credentials') {
      return new Response(null, { status: 302, headers: { location: 'https://user:pass@example.org/' } });
    }
    if (url === 'https://example.com/loop') {
      return new Response(null, { status: 302, headers: { location: 'https://example.com/loop' } });
    }
    if (url === 'https://example.com/good') {
      return new Response(null, { status: 302, headers: { location: 'https://example.org/prices' } });
    }
    if (url === 'https://example.org/prices') return html('Green fee THB 3,200 caddie cart');
    throw new Error('unexpected fetch ' + url);
  });
  try {
    for (const path of ['to-metadata', 'to-private', 'to-credentials']) {
      const before = stub.calls.length;
      const r = await post(env(), '/api/research', { courseId: 1, website: `https://example.com/${path}` });
      assert.equal(r.body.status, 'Sources unreachable just now', path);
      assert.equal(stub.calls.length, before + 1, path + ': redirect target must not be fetched');
    }
    const loop = await post(env(), '/api/research', { courseId: 1, website: 'https://example.com/loop' });
    assert.equal(loop.body.status, 'Sources unreachable just now');
    assert.equal(stub.calls.filter((u) => u.endsWith('/loop')).length, 4, 'initial fetch plus 3 redirects');
    const good = await post(env(), '/api/research', { courseId: 1, website: 'https://example.com/good' });
    assert.equal(good.body.status, 'Research checked live');
    assert.deepEqual(Object.values(good.body.findings)[0].pricesFound, [3200]);
  } finally { stub.restore(); }
});

test('fetchText: response body is stream-capped and content type is allowlisted', async () => {
  let cancelled = false;
  let pulled = 0;
  const bigStream = new ReadableStream({
    pull(controller) {
      pulled += 100000;
      controller.enqueue(new TextEncoder().encode('x'.repeat(100000)));
      if (pulled >= 5000000) controller.close();
    },
    cancel() { cancelled = true; },
  });
  const stub = stubFetch(async (url) => {
    if (url.endsWith('/big')) {
      return new Response(bigStream, { status: 200, headers: { 'content-type': 'text/html' } });
    }
    if (url.endsWith('/pdf')) {
      return new Response('THB 9,999', { status: 200, headers: { 'content-type': 'application/pdf' } });
    }
    if (url.endsWith('/image')) {
      return new Response('THB 9,999', { status: 200, headers: { 'content-type': 'image/png' } });
    }
    if (url.endsWith('/notype')) {
      const r = new Response('THB 9,999', { status: 200 });
      r.headers.delete('content-type');
      return r;
    }
    throw new Error('unexpected fetch ' + url);
  });
  try {
    const big = await post(env(), '/api/research', { courseId: 1, website: 'https://example.com/big' });
    assert.equal(big.body.status, 'Research checked live');
    assert.equal(cancelled, true, 'oversized stream must be cancelled at the cap');
    assert.ok(pulled <= 600000, `must stop pulling near the 400k cap, pulled ${pulled}`);
    for (const path of ['pdf', 'image', 'notype']) {
      const r = await post(env(), '/api/research', { courseId: 1, website: `https://example.com/${path}` });
      assert.equal(r.body.status, 'Sources unreachable just now', path);
      assert.ok(!JSON.stringify(r.body).includes('9999'), path + ': prices must not be read');
    }
  } finally { stub.restore(); }
});

test('price-check cache key includes a hash of the sources and stored prices', async () => {
  const db = new FakeDb();
  const e = env(db);
  const stub = stubFetch(async (url) => html(url.includes('alpha') ? 'THB 1,500' : 'THB 4,500'));
  const base = {
    courseId: 7, date: '2027-03-01', time: '09:00', players: 1,
    golferType: 'visitor', cart: true, caddy: true,
    stored: { priceLow: 2000, priceHigh: 3000, caddieFee: 400, cartFee: 600, allInclusive: false },
  };
  try {
    const first = await post(e, '/api/price-check', { ...base, website: 'https://alpha.example/golf' });
    assert.deepEqual(first.body.foundPrices, [1500]);
    assert.equal(first.body.cached, undefined);
    // Same course and date, different source: must not serve the cached result.
    const other = await post(e, '/api/price-check', { ...base, website: 'https://beta.example/golf' });
    assert.deepEqual(other.body.foundPrices, [4500]);
    assert.equal(other.body.cached, undefined);
    // Different stored prices: also a different cache entry.
    const repriced = await post(e, '/api/price-check', {
      ...base, website: 'https://alpha.example/golf',
      stored: { ...base.stored, priceLow: 9999 },
    });
    assert.equal(repriced.body.cached, undefined);
    assert.equal(stub.calls.length, 3);
    // Exact repeat: cached, no new fetch.
    const repeat = await post(e, '/api/price-check', { ...base, website: 'https://alpha.example/golf' });
    assert.equal(repeat.body.cached, true);
    assert.deepEqual(repeat.body.foundPrices, [1500]);
    assert.equal(stub.calls.length, 3);
  } finally { stub.restore(); }
});

test('join: rate limited, and only succeeds while spots remain', async () => {
  const db = new FakeDb();
  const e = env(db);
  db.rounds.set(1, { id: 1, spots: 1 });
  const first = await post(e, '/api/rounds/join', { id: 1 });
  assert.equal(first.status, 200);
  assert.equal(db.rounds.get(1).spots, 0);
  const full = await post(e, '/api/rounds/join', { id: 1 });
  assert.equal(full.status, 409);
  assert.equal(db.rounds.get(1).spots, 0, 'spots must not go negative or be taken twice');
  const missing = await post(e, '/api/rounds/join', { id: 999 });
  assert.equal(missing.status, 409);
  const bad = await post(e, '/api/rounds/join', { id: 'x' });
  assert.equal(bad.status, 400);
  // Rate limit: 20 joins a day per IP, the 21st is refused.
  for (let i = 2; i <= 30; i += 1) db.rounds.set(i, { id: i, spots: 3 });
  const ip = '203.0.113.50';
  for (let i = 2; i <= 21; i += 1) {
    const r = await post(e, '/api/rounds/join', { id: i }, ip);
    assert.equal(r.status, 200, `join ${i - 1} of 20`);
  }
  const over = await post(e, '/api/rounds/join', { id: 22 }, ip);
  assert.equal(over.status, 429);
  assert.equal(db.rounds.get(22).spots, 3, 'rate-limited join must not take a spot');
});

test('sync: nested sync and non-allowlisted paths are rejected, valid items still run', async () => {
  const db = new FakeDb();
  const e = env(db);
  const r = await post(e, '/api/sync', {
    items: [
      { path: '/api/sync', payload: { items: [{ path: '/api/posts', payload: { name: 'A', title: 'T', body: 'nested' } }] } },
      { path: '/api/health', payload: {} },
      { path: '/api/posts', payload: { name: 'A', title: 'T', body: 'queued offline' } },
      { path: '/api/posts', payload: 'not-an-object' },
      'garbage',
    ],
  });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.results.map((x) => x.status), [400, 400, 200, 400, 400]);
  assert.equal(r.body.synced, 1);
  assert.equal(db.posts.length, 1);
  assert.equal(db.posts[0].body, 'queued offline');
  const noItems = await post(e, '/api/sync', {});
  assert.equal(noItems.status, 400);
});

test('rateLimit fails closed when the counter store errors', async () => {
  const db = new FakeDb();
  db.failRateLimit = true;
  const e = env(db);
  const r = await post(e, '/api/posts', { name: 'A', title: 'T', body: 'hello' });
  assert.equal(r.status, 429);
  assert.equal(db.posts.length, 0, 'nothing may be written when the limiter is down');
  const join = await post(e, '/api/rounds/join', { id: 1 });
  assert.equal(join.status, 429);
});

test('request body is capped, and malformed bodies are rejected', async () => {
  const e = env();
  const big = JSON.stringify({ name: 'A', title: 'T', body: 'x'.repeat(70000) });
  const tooLarge = await post(e, '/api/posts', big);
  assert.equal(tooLarge.status, 413);
  // Same cap when the size only shows up in the stream, not the header.
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(big));
      controller.close();
    },
  });
  const req = new Request('https://golf.example/api/posts', {
    method: 'POST', duplex: 'half',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.60' },
    body: stream,
  });
  const streamed = await worker.fetch(req, e);
  assert.equal(streamed.status, 413);
  const invalid = await post(e, '/api/posts', '{not json');
  assert.equal(invalid.status, 400);
  const array = await post(e, '/api/posts', '[1,2,3]');
  assert.equal(array.status, 400);
  // A normal body still works.
  const ok = await post(e, '/api/posts', { name: 'A', title: 'T', body: 'fine' });
  assert.equal(ok.status, 200);
});

test('server errors carry no internal detail', async () => {
  const db = new FakeDb();
  db.failPostsSelect = true;
  const res = await worker.fetch(
    new Request('https://golf.example/api/posts', { headers: { 'cf-connecting-ip': '203.0.113.70' } }),
    env(db),
  );
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.deepEqual(body, { error: 'Server error' });
  // Same inside sync results.
  const db2 = new FakeDb();
  db2.failPostsInsert = true;
  const r = await post(env(db2), '/api/sync', {
    items: [{ path: '/api/posts', payload: { name: 'A', title: 'T', body: 'x' } }],
  });
  assert.equal(r.body.results[0].status, 500);
  assert.ok(!JSON.stringify(r.body).includes('secret'), 'sync must not leak error detail');
});
