import crypto from 'node:crypto';
import { getConfig, missingMagickVoiceSettings } from './config.js';
import * as db from './db.js';
import { buildCallPayload, buildPromptVariables, createCall, extractCallId, fetchCall, redactPayload } from './magickvoice.js';
import { ACTIVE_STATUSES, FINAL_STATUSES, STATUSES, nextCallStatus, parseMagickVoicePayload } from './payload.js';
import { buildSuggestions, catalogForPrompt, matchProductsByNames, parseProductIds, preferencesFromDimensions } from './recommend.js';

const newExternalRef = (userId) => `gg-${userId}-${Date.now().toString(36)}-${crypto.randomBytes(2).toString('hex')}`;

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * The shopper approved a call: create the request and ask MagickVoice to call them.
 * Throws RequestError for things the shopper can fix (active call, daily limit).
 */
export async function requestSuggestionCall({ userId, phone }) {
  const cfg = getConfig();
  const user = db.getUser(userId);
  if (!user) throw new RequestError('Account not found', 404);

  const mine = db.listRequests({ userId });
  const active = mine.find((r) => ACTIVE_STATUSES.has(r.status));
  if (active) throw new RequestError('A call is already in progress. Your suggestions will appear here when it ends.', 409);
  const dayAgo = Date.now() - 86400000;
  if (mine.filter((r) => new Date(r.createdAt).getTime() > dayAgo).length >= cfg.store.maxRequestsPerDay) {
    throw new RequestError(`You can request up to ${cfg.store.maxRequestsPerDay} calls a day. Please try again tomorrow.`, 429);
  }
  const missing = missingMagickVoiceSettings(cfg);
  if (missing.length) throw new RequestError('Our gift assistant is not available right now. Please try again later.', 503);

  const catalog = catalogForPrompt(db.listProducts());
  const variables = buildPromptVariables({ user, catalog });
  const req = db.createRequest({ userId: user.id, phone, externalRefId: newExternalRef(user.id) });

  let payload;
  try {
    payload = buildCallPayload({ user, phone, request: req, variables });
  } catch (err) {
    return db.updateRequest(req.id, { status: 'trigger_failed', error: err.message }, { type: 'error', text: err.message });
  }
  db.updateRequest(req.id, { callRequest: redactPayload(payload) });

  try {
    const resp = await createCall(payload);
    const parsed = parseMagickVoicePayload(resp);
    return db.updateRequest(
      req.id,
      {
        mvCallId: extractCallId(resp),
        callResponse: resp,
        rawStatus: parsed.rawStatus,
        status: nextCallStatus('call_queued', parsed.statusClass),
      },
      { type: 'call', text: `MagickVoice accepted the call${parsed.rawStatus ? ` (${parsed.rawStatus})` : ''}` },
    );
  } catch (err) {
    console.warn('[suggestions] MagickVoice rejected call', req.id, err.message);
    return db.updateRequest(req.id, { status: 'trigger_failed', error: err.message, callResponse: err.body || null }, { type: 'error', text: err.message });
  }
}

/**
 * Product ids the agent named on the call, best first:
 *   "Recommended Product IDs" (generic script), then the gift the caller chose and the
 *   gifts suggested (Tara bot: chosen_gift, suggested_gifts), matched to catalog names.
 */
function agentProductIds(dims, products) {
  const active = products.filter((p) => p.active);
  const out = [];
  const add = (ids) => ids.forEach((id) => !out.includes(id) && out.push(id));
  add(parseProductIds(dims.recommended_product_ids ?? dims.product_ids));
  for (const key of ['chosen_gift', 'recommended_products', 'suggested_gifts', 'whatsapp_gift_list', 'recommended_gifts']) {
    const raw = dims[key];
    if (!raw) continue;
    const ids = parseProductIds(raw);
    add(ids.length ? ids : matchProductsByNames(raw, active));
  }
  return out;
}

/** Applies one parsed MagickVoice update (webhook or API sync) to a request. */
export function applyMagickVoiceUpdate(request, parsed) {
  const cfg = getConfig();
  const patch = {};

  if (parsed.mvCallId && !request.mvCallId) patch.mvCallId = parsed.mvCallId;
  if (parsed.rawStatus) patch.rawStatus = parsed.rawStatus;
  if (parsed.recordingUrl) patch.recordingUrl = parsed.recordingUrl;
  if (parsed.talkTimeSeconds != null) patch.talkTimeSeconds = parsed.talkTimeSeconds;

  let status = nextCallStatus(request.status, parsed.statusClass);

  if (parsed.analysis) {
    const products = db.listProducts();
    const dims = parsed.analysis.dimensions || {};
    const prefs = preferencesFromDimensions(dims);
    const agentIds = agentProductIds(dims, products);
    const suggestions = buildSuggestions({ products, agentIds, prefs, limit: cfg.store.maxSuggestions });
    Object.assign(patch, {
      analysis: parsed.analysis,
      preferences: prefs,
      summary: parsed.analysis.summary,
      recommendedIds: agentIds,
      suggestions,
      completedAt: request.completedAt || db.now(),
    });
    status = suggestions.length ? 'ready' : 'no_match';
  }
  patch.status = status;

  // WhatsApp: sent by the MagickVoice automation (WhatsApp step → Webhook step).
  const wa = request.whatsapp || { status: 'not_sent' };
  let waNext = null;
  if (parsed.whatsappOverride) waNext = { status: parsed.whatsappOverride, detail: 'Reported in MagickVoice webhook payload' };
  else if (FINAL_STATUSES.has(status) && parsed.isAutomationEnvelope && cfg.mv.automationSendsWhatsapp) waNext = { status: 'sent', detail: 'Sent by MagickVoice automation' };
  else if (FINAL_STATUSES.has(status) && wa.status === 'not_sent' && (request.callRequest?.automation_ids || []).length) waNext = { status: 'pending', detail: 'Waiting for the MagickVoice automation to confirm' };
  if (waNext && waNext.status !== wa.status && !(wa.status === 'sent' && waNext.status === 'pending')) {
    patch.whatsapp = { ...waNext, at: db.now() };
  }

  const events = [];
  if (status !== request.status) {
    const label = STATUSES[status]?.label || status;
    events.push({ type: 'status', text: status === 'ready' ? `${label}: ${patch.suggestions.length} products` : label });
  }
  if (patch.whatsapp) events.push({ type: 'whatsapp', text: `WhatsApp: ${patch.whatsapp.status === 'sent' ? 'message sent' : patch.whatsapp.status} — ${patch.whatsapp.detail}` });
  return db.updateRequest(request.id, patch, events);
}

/** Pulls status + analysis via GET /proxy/calls/:id (fallback when webhooks can't reach us). */
export async function syncRequest(id) {
  const req = db.getRequest(id);
  if (!req) throw new RequestError('Request not found', 404);
  if (!req.mvCallId) throw new RequestError('This request has no MagickVoice call id yet.', 409);
  const parsed = parseMagickVoicePayload(await fetchCall(req.mvCallId));
  return applyMagickVoiceUpdate(req, parsed);
}

/** Recompute suggestions from the stored analysis (e.g. after catalog changes). */
export function recomputeSuggestions(id) {
  const req = db.getRequest(id);
  if (!req?.analysis) throw new RequestError('No call analysis to work from yet.', 409);
  return applyMagickVoiceUpdate(req, { analysis: req.analysis, statusClass: null });
}

/** Request + product objects for display. */
export function hydrate(req) {
  if (!req) return null;
  const items = (req.suggestions || []).map((s) => ({ ...s, product: db.getProduct(s.productId) })).filter((s) => s.product);
  return { ...req, items };
}

/* ── Public picks page (/p/<shareToken>), the link sent on WhatsApp ── */

const lastOnDemandSync = new Map();
const ON_DEMAND_SYNC_MS = 10000;
const WHATSAPP_AGENT = /whatsapp/i;

/**
 * Picks for the login-free page that the WhatsApp automation links to.
 *
 * The automation fires on "After analysis is ready", which can be before our own webhook
 * step has delivered the analysis. So if the call has no picks yet, pull the analysis
 * from MagickVoice right now. WhatsApp's link-preview fetch then already lists the products.
 *
 * A fetch from WhatsApp's link-preview crawler is also proof the message was sent, so it
 * marks WhatsApp as sent when nothing else has confirmed it.
 */
export async function getPublicPicks(token, { userAgent = '' } = {}) {
  let req = db.getRequestByShareToken(token);
  if (!req) return null;

  const last = lastOnDemandSync.get(req.id) || 0;
  if (ACTIVE_STATUSES.has(req.status) && req.mvCallId && Date.now() - last > ON_DEMAND_SYNC_MS) {
    lastOnDemandSync.set(req.id, Date.now());
    try {
      req = (await syncRequest(req.id)) || req;
    } catch (err) {
      console.warn('[picks] on-demand sync failed', req.id, err.message);
    }
  }

  if (WHATSAPP_AGENT.test(userAgent) && req.whatsapp?.status !== 'sent') {
    req = db.updateRequest(
      req.id,
      { whatsapp: { status: 'sent', detail: 'WhatsApp loaded the picks link preview', at: db.now() } },
      { type: 'whatsapp', text: 'WhatsApp: message sent — WhatsApp loaded the picks link preview' },
    );
  }

  const user = db.getUser(req.userId);
  const { items } = hydrate(req);
  return {
    status: req.status,
    statusLabel: STATUSES[req.status]?.label || req.status,
    shopperText: STATUSES[req.status]?.shopper || '',
    firstName: String(user?.name || '').split(' ')[0] || '',
    summary: req.summary || null,
    requestId: req.id,
    items: items.filter((i) => i.product.active !== false),
  };
}

/** One line per pick, used for the WhatsApp link-preview description. */
export function picksPreviewText(picks, { max = 6 } = {}) {
  if (!picks?.items?.length) return picks?.shopperText || '';
  return picks.items
    .slice(0, max)
    .map((i, n) => `${n + 1}. ${i.product.name} – ₹${Number(i.product.price).toLocaleString('en-IN')}`)
    .join('\n');
}
