/**
 * MagickVoice platform API client (same auth as the screening CRM).
 *
 *   X-Platform-Key: mgkp_...   X-Tenant-Id   X-Account-Id
 *
 *   POST /proxy/calls        start one outbound AI call
 *   GET  /proxy/calls/:id    call detail incl. status + call_analysis
 *   GET  /credits            connection test
 */
import { activeVoiceSettings, getConfig, isPublicHttps, missingMagickVoiceSettings, picksUrl, suggestionsUrl, webhookUrl } from './config.js';

export class MagickVoiceError extends Error {
  constructor(message, status = 0, body = null) {
    super(message);
    this.name = 'MagickVoiceError';
    this.status = status;
    this.body = body;
  }
}

function errorMessage(data, status) {
  if (!data) return `MagickVoice API error (HTTP ${status})`;
  const msg = [data.message, data.error?.message, data.error, data.detail, data.errors?.[0]?.message].find((m) => typeof m === 'string' && m.trim());
  if (msg) return `${msg} (HTTP ${status})`;
  if (Array.isArray(data.detail)) return `${JSON.stringify(data.detail).slice(0, 300)} (HTTP ${status})`;
  return `MagickVoice API error (HTTP ${status})`;
}

async function request(method, pathname, body) {
  const cfg = getConfig();
  const missing = missingMagickVoiceSettings(cfg);
  if (missing.length) throw new MagickVoiceError(`MagickVoice is not configured. Missing: ${missing.join(', ')}`);
  const headers = {
    Accept: 'application/json',
    'X-Platform-Key': cfg.mv.apiKey,
    'X-Tenant-Id': cfg.mv.tenantId,
    'X-Account-Id': cfg.mv.accountId,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${cfg.mv.apiBase}${pathname}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    throw new MagickVoiceError(`Could not reach MagickVoice: ${err.message}`);
  }
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text.slice(0, 2000) };
  }
  if (!res.ok) throw new MagickVoiceError(errorMessage(data, res.status), res.status, data);
  return data;
}

/** Values injected into the "Gift Genie Assistant" call script. */
export function buildPromptVariables({ user, catalog }) {
  const cfg = getConfig();
  return {
    agent_name: cfg.store.agentName,
    store_name: cfg.store.name,
    customer_name: user.name,
    customer_first_name: String(user.name || '').split(' ')[0] || user.name,
    gift_catalog: catalog,
  };
}

/** Body for POST /proxy/calls — same shape as MagickVoice's Initiate Call screen. */
export function buildCallPayload({ user, phone, request: req, variables }) {
  const cfg = getConfig();
  const link = suggestionsUrl(req.id, cfg);
  const recipient = {
    phone,
    name: user.name,
    // Exposed to automations as {{callee.metadata.*}} — used by the WhatsApp step.
    metadata: {
      customer_name: user.name,
      customer_first_name: variables.customer_first_name,
      email: user.email,
      user_id: String(user.id),
      request_id: String(req.id),
      external_ref_id: req.externalRefId,
      suggestions_url: link,
      // Login-free page listing the picked products; WhatsApp shows them in the link preview.
      picks_url: picksUrl(req.shareToken, cfg),
      store_name: cfg.store.name,
      agent_name: cfg.store.agentName,
    },
  };
  const voice = activeVoiceSettings(cfg);
  if (voice.isCustom && !voice.voiceStackId) throw new MagickVoiceError('MAGICKVOICE_CUSTOM_VOICE_STACK_ID is required when MAGICKVOICE_AI_PIPELINE=custom');
  if (voice.language) recipient.language = voice.language;

  const payload = {
    external_ref_id: req.externalRefId,
    recipient,
    config: {
      ai_pipeline: voice.pipeline,
      ...(voice.isCustom ? { voice_stack_id: voice.voiceStackId } : {}),
      ...(voice.voice ? { voice: voice.voice } : {}),
      prompt_template_id: cfg.mv.promptId,
      caller_id: cfg.mv.callerId,
      prompt_variables: variables,
      enable_recording: cfg.mv.enableRecording,
      machine_detection: cfg.mv.machineDetection,
      hangup_on_machine: cfg.mv.machineDetection,
    },
  };
  if (cfg.mv.sendCallWebhook && isPublicHttps(cfg.publicBaseUrl)) payload.webhook_url = webhookUrl(cfg);
  if (cfg.mv.automationIds.length) payload.automation_ids = cfg.mv.automationIds;
  return payload;
}

export function extractCallId(resp) {
  if (!resp || typeof resp !== 'object') return null;
  return resp.call_id ?? resp.core_resource_id ?? resp.id ?? resp.data?.call_id ?? resp.data?.id ?? resp.call?.id ?? resp.call?.call_id ?? resp.interaction?.core_resource_id ?? null;
}

export const createCall = (payload) => request('POST', '/proxy/calls', payload);
export const fetchCall = (id) => request('GET', `/proxy/calls/${encodeURIComponent(id)}`);
export const fetchCredits = () => request('GET', '/credits');

/** Removes secrets / the long catalog before a payload is stored or shown. */
export function redactPayload(payload) {
  const copy = JSON.parse(JSON.stringify(payload));
  if (copy.webhook_url) copy.webhook_url = copy.webhook_url.replace(/token=[^&]+/, 'token=***');
  const vars = copy.config?.prompt_variables;
  if (vars?.gift_catalog) vars.gift_catalog = `(${vars.gift_catalog.split('\n').length} products)`;
  return copy;
}
