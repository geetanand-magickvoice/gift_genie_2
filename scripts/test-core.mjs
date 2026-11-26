/**
 * Server-side end-to-end test (API routes + MagickVoice integration) with plain Node.
 * A mock MagickVoice API runs on a local port — no real calls, no Next.js needed.
 *
 *   npm test
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-test-'));

/* ─── Mock MagickVoice ─────────────────────────────────────────── */
const received = [];
const calls = new Map();
let analysisFor = () => ({
  common: { summary: 'Customer wants an anniversary gift for his wife.', overall_sentiment: { label: 'Positive' } },
  custom: {
    Recipient: 'Wife',
    Occasion: '5th wedding anniversary',
    Budget: 'under 3000',
    Interests: 'loves photography and coffee, enjoys home decor',
    Recommended_Product_IDs: 'GG-104, GG-204, GG-999, gg 503',
    Gift_Summary: 'Anniversary gift for wife, under ₹3,000, likes photography & coffee.',
    Call_Outcome: 'COMPLETED',
  },
});
const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const entry = { method: req.method, url: req.url, headers: req.headers, body: body ? JSON.parse(body) : null };
    received.push(entry);
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (req.headers['x-platform-key'] !== 'mgkp_test_key') return send(401, { message: 'Invalid API key' });
    if (req.method === 'POST' && req.url === '/proxy/calls') {
      if (entry.body.recipient?.phone === '+919999999999') return send(422, { message: 'Phone number is on DND list' });
      const id = crypto.randomUUID();
      calls.set(id, entry.body);
      return send(201, { call_id: id, status: 'queued', external_ref_id: entry.body.external_ref_id });
    }
    const m = /^\/proxy\/calls\/([\w-]+)$/.exec(req.url);
    if (req.method === 'GET' && m) {
      if (!calls.has(m[1])) return send(404, { message: 'Call not found' });
      return send(200, { call_id: m[1], status: 'completed', talk_time_seconds: 151, recording_url: 'https://example.com/r.mp3', call_analysis: analysisFor(m[1]) });
    }
    if (req.method === 'GET' && req.url === '/credits') return send(200, { balance: 1234.5 });
    send(404, { message: 'not found' });
  });
});
await new Promise((r) => mock.listen(0, '127.0.0.1', r));

Object.assign(process.env, {
  DATA_DIR: dataDir,
  MAGICKVOICE_API_BASE_URL: `http://127.0.0.1:${mock.address().port}`,
  MAGICKVOICE_API_KEY: 'mgkp_test_key',
  MAGICKVOICE_TENANT_ID: 'tenant-1',
  MAGICKVOICE_ACCOUNT_ID: 'account-1',
  MAGICKVOICE_PROMPT_ID: 'prompt-gift',
  MAGICKVOICE_CALLER_ID: '+919429391386',
  MAGICKVOICE_AI_PIPELINE: 'platinum',
  MAGICKVOICE_AUTOMATION_IDS: 'auto_wa',
  PUBLIC_BASE_URL: 'https://giftgenie.example.com',
  WEBHOOK_TOKEN: 'tok_secret',
  ADMIN_EMAIL: 'admin@giftgenie.test',
  ADMIN_PASSWORD: 'admin-pass-1',
  SESSION_SECRET: 'test-secret',
});

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const route = (p) => import(path.join(root, 'src/app/api', p, 'route.js'));
const signup = await route('auth/signup');
const login = await route('auth/login');
const reqRoute = await route('suggestions/request');
const statusRoute = await route('suggestions/status');
const webhook = await route('webhooks/magickvoice');
const adminLogin = await route('admin/login');
const syncRoute = await route('admin/requests/[id]/sync');
const productsRoute = await route('admin/products');
const testRoute = await route('admin/integration/test');
const recommend = await import(path.join(root, 'src/lib/recommend.js'));
const { SEED_PRODUCTS: seedProducts } = await import(path.join(root, 'src/lib/seed-products.js'));
const picksLib = await import(path.join(root, 'src/lib/suggestions.js'));
const dbLib = await import(path.join(root, 'src/lib/db.js'));

const BASE = 'http://localhost:3000';
const post = (url, body, headers = {}) => new Request(`${BASE}${url}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const get = (url, headers = {}) => new Request(`${BASE}${url}`, { headers });
const cookieOf = (res) => res.headers.get('set-cookie').split(';')[0];

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}\n    ${err.stack}`);
    process.exitCode = 1;
  }
}

let userCookie, adminCookie, requestId, mvCallId, shareToken;

console.log('Recommendation engine');
await test('budget parsing', () => {
  assert.deepEqual(recommend.parseBudget('under 2k').max, 2000);
  const r = recommend.parseBudget('₹1,500 - 3,000');
  assert.equal(r.min, 1500);
  assert.equal(r.max, 3000);
  assert.equal(recommend.parseBudget('around 2000').max, 2500);
});
await test('preferences from dimensions', () => {
  const p = recommend.preferencesFromDimensions({ recipient: 'my mother', occasion: 'Diwali', interests: 'tea and gardening', budget: 'below 1500' });
  assert.ok(p.recipientTags.includes('mom'));
  assert.deepEqual(p.occasionTags, ['diwali']);
  assert.ok(p.interestTags.includes('tea') && p.interestTags.includes('gardening'));
  assert.equal(p.budgetRange.max, 1500);
});
await test('product id parsing', () => assert.deepEqual(recommend.parseProductIds('GG-104, gg 204; GG_301'), ['GG-104', 'GG-204', 'GG-301']));

await test('Tara bot fields (gift_genie_v2): chosen + suggested gift names map to catalog products', () => {
  const dims = { relation_to_caller: 'partner', recipient_gender_hint: 'girl', recipient_age_group: '18_24', budget_band: '1000_2000', occasion: 'just_because', recipient_persona: 'soft_girl', chosen_gift: 'N/A', suggested_gifts: 'Kuromi or Cinnamoroll plushie | Butterfly necklace set | Ribbon-tied mini hamper' };
  const prefs = recommend.preferencesFromDimensions(dims);
  assert.ok(prefs.recipientTags.includes('her') && !prefs.recipientTags.includes('kids'));
  assert.equal(prefs.budgetRange.max, 2000);
  assert.ok(prefs.interestTags.includes('soft-girl'));
  assert.equal(recommend.matchProductByName('Sunset projection lamp', seedProducts).id, 'GG-1063');
  const ids = recommend.matchProductsByNames(dims.suggested_gifts, seedProducts);
  assert.deepEqual(ids, ['GG-1007', 'GG-1004', 'GG-1005']);
  const picks = recommend.buildSuggestions({ products: seedProducts, agentIds: ids, prefs, limit: 6 });
  assert.equal(picks.length, 6);
  assert.ok(picks.every((x) => seedProducts.find((p) => p.id === x.productId).price <= 2000));
});
await test('dates format the same on server and browser', async () => {
  const f = await import(path.join(root, 'src/lib/format.js'));
  assert.equal(f.fmtDateTime('2026-11-26T08:47:00Z'), '26 Nov, 02:17 pm');
  assert.equal(f.fmtDateTime('2026-11-25T18:35:00Z'), '26 Nov, 12:05 am');
});

console.log('Shopper');
await test('signup validates fields', async () => {
  const res = await signup.POST(post('/api/auth/signup', { name: 'A', email: 'bad', phone: '123', password: 'x' }));
  assert.equal(res.status, 400);
  const j = await res.json();
  assert.ok(j.errors.name && j.errors.email && j.errors.phone && j.errors.password);
});
await test('signup creates account + session', async () => {
  const res = await signup.POST(post('/api/auth/signup', { name: 'Ravi Kumar', email: 'Ravi@Example.com', phone: '98765 43210', password: 'password123' }));
  assert.equal(res.status, 201);
  const j = await res.json();
  assert.equal(j.user.phone, '+919876543210');
  assert.equal(j.user.passwordHash, undefined);
  userCookie = cookieOf(res);
});
await test('duplicate email rejected; login works', async () => {
  const dup = await signup.POST(post('/api/auth/signup', { name: 'Ravi', email: 'ravi@example.com', phone: '9876543210', password: 'password123' }));
  assert.equal(dup.status, 400);
  assert.equal((await login.POST(post('/api/auth/login', { email: 'ravi@example.com', password: 'nope' }))).status, 401);
  const ok = await login.POST(post('/api/auth/login', { email: 'ravi@example.com', password: 'password123' }));
  assert.equal(ok.status, 200);
});
await test('call request needs login and consent', async () => {
  assert.equal((await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9876543210' }))).status, 401);
  assert.equal((await reqRoute.POST(post('/api/suggestions/request', { phone: '9876543210' }, { cookie: userCookie }))).status, 400);
});
await test('approved call → MagickVoice POST /proxy/calls with catalog + WhatsApp metadata', async () => {
  const res = await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9876543210' }, { cookie: userCookie }));
  assert.equal(res.status, 201);
  const j = await res.json();
  requestId = j.request.id;
  assert.equal(j.request.status, 'call_queued');
  const sent = received.find((r) => r.url === '/proxy/calls').body;
  assert.equal(sent.recipient.phone, '+919876543210');
  assert.equal(sent.config.prompt_template_id, 'prompt-gift');
  assert.equal(sent.config.prompt_variables.customer_name, 'Ravi Kumar');
  assert.match(sent.config.prompt_variables.gift_catalog, /GG-104 \| Star Map/);
  assert.equal(sent.recipient.metadata.request_id, String(requestId));
  assert.equal(sent.recipient.metadata.suggestions_url, `https://giftgenie.example.com/suggestions?r=${requestId}`);
  assert.deepEqual(sent.automation_ids, ['auto_wa']);
  shareToken = dbLib.getRequest(requestId).shareToken;
  assert.ok(shareToken && shareToken.length >= 20, 'unguessable share token');
  assert.equal(sent.recipient.metadata.picks_url, `https://giftgenie.example.com/p/${shareToken}`);
  assert.match(sent.webhook_url, /\/api\/webhooks\/magickvoice\?token=tok_secret$/);
  mvCallId = [...calls.keys()][0];
});
await test('second request while one is active → 409', async () => {
  const res = await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9876543210' }, { cookie: userCookie }));
  assert.equal(res.status, 409);
});

console.log('Webhooks');
await test('rejects bad token', async () => {
  const res = await webhook.POST(post('/api/webhooks/magickvoice?token=wrong', { call_id: mvCallId, status: 'in_progress' }));
  assert.equal(res.status, 401);
});
await test('live status: in_progress', async () => {
  const res = await webhook.POST(post('/api/webhooks/magickvoice?token=tok_secret', { call_id: mvCallId, status: 'in_progress' }));
  const j = await res.json();
  assert.equal(j.status, 'call_in_progress');
});
await test('automation envelope (After analysis is ready) → suggestions + WhatsApp sent', async () => {
  const envelope = {
    version: 1,
    event: 'call.analysis_ready',
    automation_id: 'auto_wa',
    run_id: 'run_1',
    context: {
      call: { id: mvCallId, status: 'completed', talk_time_seconds: 151 },
      callee: { phone: '+919876543210', name: 'Ravi Kumar', metadata: { request_id: String(requestId) } },
      analysis: { dimensions: analysisFor().custom, common: analysisFor().common },
    },
  };
  const res = await webhook.POST(post('/api/webhooks/magickvoice?token=tok_secret', envelope, { 'idempotency-key': 'run_1' }));
  const j = await res.json();
  assert.equal(j.matched, true);
  assert.equal(j.status, 'ready');
  assert.equal(j.whatsapp, 'sent');
  // duplicate delivery ignored
  const dup = await (await webhook.POST(post('/api/webhooks/magickvoice?token=tok_secret', envelope, { 'idempotency-key': 'run_1' }))).json();
  assert.equal(dup.duplicate, true);
});
await test('shopper sees suggestions: agent picks first, over-budget & unknown ids dropped, matches fill the rest', async () => {
  const res = await statusRoute.GET(get(`/api/suggestions/status?r=${requestId}`, { cookie: userCookie }));
  const { requests } = await res.json();
  const r = requests[0];
  const ids = r.items.map((i) => i.productId);
  assert.equal(ids[0], 'GG-104'); // agent pick within budget
  assert.equal(ids[1], 'GG-503'); // "gg 503" parsed
  assert.ok(!ids.includes('GG-204'), 'GG-204 (₹5,499) is over the ₹3,000 budget');
  assert.ok(!ids.includes('GG-999'));
  assert.ok(r.items.length >= 4 && r.items.length <= 6, `got ${r.items.length}`);
  assert.ok(r.items.slice(2).every((i) => i.source === 'match' && i.product.price <= 3600));
  assert.equal(r.analysis, undefined, 'raw analysis not exposed to shopper');
  console.log('      →', r.items.map((i) => `${i.productId} ${i.product.name} ₹${i.product.price} [${i.source}]`).join('\n        '));
});
await test('other users cannot read the request', async () => {
  const s = await signup.POST(post('/api/auth/signup', { name: 'Meera', email: 'meera@example.com', phone: '9123456789', password: 'password123' }));
  const res = await statusRoute.GET(get(`/api/suggestions/status?r=${requestId}`, { cookie: cookieOf(s) }));
  assert.equal(res.status, 404);
});

console.log('WhatsApp picks link');
await test('picks link lists every item with its price (WhatsApp link preview text)', async () => {
  const picks = await picksLib.getPublicPicks(shareToken);
  assert.equal(picks.firstName, 'Ravi');
  assert.equal(picks.items[0].productId, 'GG-104');
  const preview = picksLib.picksPreviewText(picks);
  assert.match(preview, /^1\. Star Map of Your Special Night – ₹1,499\n2\. Single-Origin Coffee Tasting Kit – ₹1,199/);
  assert.equal(preview.split('\n').length, picks.items.length);
  assert.equal(await picksLib.getPublicPicks('not-a-real-token'), null);
});
await test('automation sends WhatsApp before our webhook: picks link pulls the analysis on demand', async () => {
  analysisFor = () => ({ custom: { Recipient: 'my sister', Occasion: 'birthday', Budget: 'around 1500', 'WhatsApp Gift List': '1) Bestseller Book Bundle (3 novels) – ₹1,099 · 2) Leather Journal & Fountain Pen – ₹1,299' } });
  const s = await login.POST(post('/api/auth/login', { email: 'meera@example.com', password: 'password123' }));
  const r = await (await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9123456789' }, { cookie: cookieOf(s) }))).json();
  assert.equal(r.request.status, 'call_queued');
  const token = dbLib.getRequest(r.request.id).shareToken;
  const picks = await picksLib.getPublicPicks(token, { userAgent: 'WhatsApp/2.23.20.0' });
  assert.equal(picks.status, 'ready');
  assert.deepEqual(picks.items.slice(0, 2).map((i) => i.productId), ['GG-801', 'GG-802'], 'names in WhatsApp Gift List map to catalog ids, in order');
});
await test('WhatsApp loading the link preview marks the message Sent', async () => {
  const req = dbLib.listRequests({}).find((x) => x.phone === '+919123456789' && x.status === 'ready' && x.whatsapp?.detail?.includes('link preview'));
  assert.ok(req, 'request marked sent by preview fetch');
  assert.equal(req.whatsapp.status, 'sent');
});
await test('WhatsApp message body carries the picks link; setup lists picks_url and the item-list field', async () => {
  const setup = await import(path.join(root, 'src/lib/setup-text.js'));
  assert.match(setup.WHATSAPP_PERSONAL_BODY, /\{\{callee\.metadata\.picks_url\}\}/);
  assert.deepEqual(setup.WHATSAPP_TEMPLATE.variables.at(-1), ['{{2}}', '{{callee.metadata.picks_url}}']);
  assert.ok(setup.CALLEE_METADATA.includes('picks_url'));
  assert.ok(setup.ANALYSIS_DIMENSIONS.some(([n]) => n === 'WhatsApp Gift List'));
});

console.log('Admin + sync');
await test('admin login + integration test', async () => {
  assert.equal((await adminLogin.POST(post('/api/admin/login', { email: 'admin@giftgenie.test', password: 'x' }))).status, 401);
  const res = await adminLogin.POST(post('/api/admin/login', { email: 'admin@giftgenie.test', password: 'admin-pass-1' }));
  adminCookie = cookieOf(res);
  const t = await (await testRoute.POST(post('/api/admin/integration/test', {}, { cookie: adminCookie }))).json();
  assert.equal(t.ok, true);
  assert.match(t.message, /1234.5/);
});
await test('sync pulls analysis via GET /proxy/calls/:id (no webhook)', async () => {
  const s = await login.POST(post('/api/auth/login', { email: 'meera@example.com', password: 'password123' }));
  const mc = cookieOf(s);
  analysisFor = () => ({ custom: { Recipient: 'my mother', Occasion: 'Diwali', Budget: 'below 1500', Interests: 'tea, gardening, puja' } });
  const r = await (await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '+91 91234 56789' }, { cookie: mc }))).json();
  const res = await syncRoute.POST(post(`/api/admin/requests/${r.request.id}/sync`, {}, { cookie: adminCookie }), { params: Promise.resolve({ id: String(r.request.id) }) });
  const j = await res.json();
  assert.equal(j.status, 'ready');
  const st = await (await statusRoute.GET(get('/api/suggestions/status', { cookie: mc }))).json();
  const items = st.requests[0].items;
  assert.ok(items.every((i) => i.product.price <= 1500 * 1.2), items.map((i) => i.product.price).join(','));
  assert.ok(items.some((i) => ['GG-504', 'GG-902', 'GG-301'].includes(i.productId)));
  assert.equal(st.requests[0].whatsapp.status, 'pending', 'sync can’t confirm WhatsApp; it is awaiting the automation');
});
await test('DND / rejected number → trigger_failed', async () => {
  const s = await signup.POST(post('/api/auth/signup', { name: 'Dnd User', email: 'dnd@example.com', phone: '9999999999', password: 'password123' }));
  const res = await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9999999999' }, { cookie: cookieOf(s) }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).request.status, 'trigger_failed');
});
await test('admin can add and deactivate a product', async () => {
  const res = await productsRoute.POST(post('/api/admin/products', { name: 'Handmade Silk Saree', category: 'Fashion & Accessories', price: 4999, mrp: 6999, recipients: 'mom, her', occasions: 'wedding, diwali', interests: 'fashion' }, { cookie: adminCookie }));
  assert.equal(res.status, 201);
  const { product } = await res.json();
  assert.match(product.id, /^GG-\d+$/);
  assert.deepEqual(product.recipients, ['mom', 'her']);
  const off = await productsRoute.POST(post('/api/admin/products', { id: product.id, active: false }, { cookie: adminCookie }));
  assert.equal((await off.json()).product.active, false);
  assert.equal((await productsRoute.POST(post('/api/admin/products', { name: 'x' }))).status, 401);
});
await test('failed call webhook → Not connected, no WhatsApp', async () => {
  analysisFor = () => null;
  const s = await login.POST(post('/api/auth/login', { email: 'ravi@example.com', password: 'password123' }));
  const r = await (await reqRoute.POST(post('/api/suggestions/request', { consent: true, phone: '9876543210' }, { cookie: cookieOf(s) }))).json();
  const id = [...calls.keys()].at(-1);
  const j = await (await webhook.POST(post('/api/webhooks/magickvoice?token=tok_secret', { call_id: id, status: 'no_answer' }))).json();
  assert.equal(j.status, 'call_failed');
  assert.equal(j.whatsapp, 'not_sent');
  assert.equal(j.requestId, r.request.id);
});

console.log(`\n${passed} checks passed${process.exitCode ? ' (with failures above)' : ''}`);
mock.close();
fs.rmSync(dataDir, { recursive: true, force: true });
