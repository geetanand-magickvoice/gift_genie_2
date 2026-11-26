import { logWebhookEvent } from '../../../../lib/db.js';
import { json } from '../../../../lib/http.js';
import { authorizeWebhook, processWebhook } from '../../../../lib/webhook.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * MagickVoice → Gift Genie webhook.
 *  • Automation Webhook step (trigger: After analysis is ready), default JSON envelope
 *  • Per-call webhook_url live status updates
 * Auth: ?token=WEBHOOK_TOKEN or X-Magick-Signature (MAGICKVOICE_WEBHOOK_SECRET).
 */
export async function POST(request) {
  const url = new URL(request.url);
  const rawBody = await request.text();
  const auth = authorizeWebhook({
    token: url.searchParams.get('token') || request.headers.get('x-webhook-token'),
    rawBody,
    signature: request.headers.get('x-magick-signature'),
    timestamp: request.headers.get('x-magick-timestamp'),
  });
  if (auth !== 'ok') return json({ error: 'Invalid webhook token or signature' }, 401);

  let body;
  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    logWebhookEvent({ event: 'invalid_json', matched: false, payload: { raw: rawBody.slice(0, 2000) } });
    return json({ error: 'Body must be JSON' }, 400);
  }
  try {
    const result = await processWebhook({
      body,
      eventHeader: request.headers.get('x-magick-event'),
      deliveryId: request.headers.get('idempotency-key') || request.headers.get('x-magick-delivery-id'),
    });
    return json(result);
  } catch (err) {
    console.error('[webhook] processing failed', err);
    return json({ error: 'Webhook processing failed' }, 500); // 5xx → MagickVoice retries
  }
}

export async function GET() {
  return json({ ok: true, endpoint: 'Gift Genie ← MagickVoice webhook receiver', method: 'POST' });
}
