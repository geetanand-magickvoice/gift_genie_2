import crypto from 'node:crypto';
import { getConfig } from './config.js';
import { safeEqual } from './auth.js';
import * as db from './db.js';
import { fetchCall } from './magickvoice.js';
import { FINAL_STATUSES, parseMagickVoicePayload } from './payload.js';
import { applyMagickVoiceUpdate } from './suggestions.js';

/** X-Magick-Signature: HMAC-SHA256 with the automation's signing secret (common variants accepted). */
export function verifyMagickSignature(rawBody, signatureHeader, timestampHeader, secret) {
  if (!secret || !signatureHeader) return false;
  const provided = String(signatureHeader)
    .split(',')
    .map((s) => s.trim().replace(/^(sha256|v1|s)=/i, ''))
    .filter((s) => s && !/^t=/.test(s));
  const messages = timestampHeader ? [`${timestampHeader}.${rawBody}`, `${timestampHeader}${rawBody}`, rawBody] : [rawBody];
  const expected = [];
  for (const m of messages) {
    const d = crypto.createHmac('sha256', secret).update(m).digest();
    expected.push(d.toString('hex'), d.toString('base64'), d.toString('base64url'));
  }
  return provided.some((p) => expected.some((e) => safeEqual(p, e) || safeEqual(p.toLowerCase(), e)));
}

export function authorizeWebhook({ token, rawBody, signature, timestamp }) {
  const cfg = getConfig();
  if (!cfg.webhookToken && !cfg.mv.webhookSecret) return 'ok'; // dev mode: nothing configured
  if (cfg.webhookToken && token && safeEqual(token, cfg.webhookToken)) return 'ok';
  if (cfg.mv.webhookSecret && verifyMagickSignature(rawBody, signature, timestamp, cfg.mv.webhookSecret)) return 'ok';
  return 'unauthorized';
}

export async function processWebhook({ body, eventHeader, deliveryId }) {
  if (db.isDeliveryProcessed(deliveryId)) return { ok: true, duplicate: true };
  let parsed = parseMagickVoicePayload(body, { eventHeader });
  const req = db.findRequest(parsed);

  if (!req) {
    db.markDeliveryProcessed(deliveryId);
    db.logWebhookEvent({ event: parsed.event, deliveryId: deliveryId || null, matched: false, mvCallId: parsed.mvCallId, payload: body });
    return { ok: true, matched: false, message: 'No suggestion request matches this payload; event logged.' };
  }

  // Analysis event without analysis in the body → fetch it from the API.
  const cfg = getConfig();
  const looksFinal = parsed.statusClass === 'completed' || /analysis/i.test(parsed.event || '');
  const mvCallId = req.mvCallId || parsed.mvCallId;
  if (looksFinal && !parsed.analysis && !FINAL_STATUSES.has(req.status) && mvCallId && cfg.mv.apiKey) {
    try {
      const detail = parseMagickVoicePayload(await fetchCall(mvCallId));
      parsed = {
        ...parsed,
        analysis: detail.analysis || parsed.analysis,
        recordingUrl: parsed.recordingUrl || detail.recordingUrl,
        rawStatus: parsed.rawStatus || detail.rawStatus,
        statusClass: parsed.statusClass || detail.statusClass,
        talkTimeSeconds: parsed.talkTimeSeconds ?? detail.talkTimeSeconds,
      };
    } catch {
      // keep what we have; the scheduler / Sync button will retry
    }
  }

  const updated = applyMagickVoiceUpdate(req, parsed);
  db.markDeliveryProcessed(deliveryId);
  db.logWebhookEvent({
    event: parsed.event,
    deliveryId: deliveryId || null,
    matched: true,
    requestId: req.id,
    mvCallId: updated.mvCallId,
    status: updated.status,
    whatsapp: updated.whatsapp?.status,
    payload: body,
  });
  return { ok: true, matched: true, requestId: req.id, status: updated.status, suggestions: updated.suggestions.length, whatsapp: updated.whatsapp?.status };
}
