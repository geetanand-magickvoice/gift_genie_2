/**
 * Fakes the end of a gift-assistant call without a real phone call: posts an
 * automation-style webhook (After analysis is ready) to your running app.
 *
 *   npm run simulate:call -- <requestId> [baseUrl]
 *   npm run simulate:call -- 3 http://localhost:3000
 *
 * Reads WEBHOOK_TOKEN from .env. Edit the dimensions below to try other answers.
 */
import fs from 'node:fs';

const [requestId, base = 'http://localhost:3000'] = process.argv.slice(2);
if (!requestId) {
  console.error('Usage: npm run simulate:call -- <requestId> [baseUrl]');
  process.exit(1);
}
const env = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
const token = (/^WEBHOOK_TOKEN=(.*)$/m.exec(env)?.[1] || '').trim().replace(/^"|"$/g, '');

const body = {
  version: 1,
  event: 'call.analysis_ready',
  automation_id: 'simulated',
  run_id: `sim_${Date.now()}`,
  context: {
    call: { status: 'completed', talk_time_seconds: 142 },
    callee: { metadata: { request_id: String(requestId) } },
    analysis: {
      common: { summary: 'Customer is looking for a birthday gift for his sister who loves reading and coffee.' },
      dimensions: {
        Recipient: 'sister',
        'Recipient Age': '27',
        Occasion: 'birthday next week',
        Budget: 'around 1500',
        Interests: 'reading, coffee, journaling',
        Avoid: 'nothing',
        'Recommended Product IDs': 'GG-801, GG-503, GG-802',
        'Recommended Products': 'Bestseller Book Bundle, Single-Origin Coffee Tasting Kit, Leather Journal & Fountain Pen',
        'WhatsApp Gift List': '1) Bestseller Book Bundle (3 novels) – ₹1,099 · 2) Single-Origin Coffee Tasting Kit – ₹1,199 · 3) Leather Journal & Fountain Pen – ₹1,299',
        'Gift Summary': 'Birthday gift for sister (27), ~₹1,500, loves books and coffee.',
        'Call Outcome': 'COMPLETED',
      },
    },
  },
};

const url = `${base.replace(/\/$/, '')}/api/webhooks/magickvoice${token ? `?token=${encodeURIComponent(token)}` : ''}`;
const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': body.run_id }, body: JSON.stringify(body) });
console.log(res.status, await res.text());
