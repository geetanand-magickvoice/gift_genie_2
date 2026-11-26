/**
 * Normalises whatever MagickVoice sends — automation webhook envelope, per-call
 * live-status webhook, or GET /proxy/calls/:id — into one shape.
 */

export const STATUSES = {
  call_queued: { label: 'Call requested', tone: 'info', shopper: 'We are connecting your call…' },
  call_in_progress: { label: 'On call', tone: 'info', shopper: 'You are on the call with our gift assistant.' },
  awaiting_analysis: { label: 'Preparing picks', tone: 'info', shopper: 'Call finished. Picking gifts from what you told us…' },
  ready: { label: 'Suggestions ready', tone: 'success', shopper: 'Your gift suggestions are ready.' },
  no_match: { label: 'Needs review', tone: 'warning', shopper: 'We could not catch enough details on the call. Request another call any time.' },
  call_failed: { label: 'Not connected', tone: 'warning', shopper: 'We could not reach you. Request another call when you are free.' },
  trigger_failed: { label: 'Call failed to start', tone: 'danger', shopper: 'We could not start the call. Please try again in a few minutes.' },
};

export const WHATSAPP_STATUSES = {
  not_sent: { label: 'Not sent', tone: 'neutral' },
  pending: { label: 'Awaiting confirmation', tone: 'info' },
  sent: { label: 'Sent', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
};

export const ACTIVE_STATUSES = new Set(['call_queued', 'call_in_progress', 'awaiting_analysis']);
export const FINAL_STATUSES = new Set(['ready', 'no_match']);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const present = (v) => v !== undefined && v !== null && v !== '';

export const normKey = (k) =>
  String(k)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const normStatus = (s) => (present(s) ? String(s).trim().toLowerCase().replace(/[_-]+/g, ' ') : '');

const QUEUED = new Set(['queued', 'initiating', 'initiated', 'scheduled', 'pending', 'created', 'dialing', 'triggering']);
const ACTIVE = new Set(['ringing', 'in progress', 'executing', 'active', 'answered', 'started', 'connected', 'ongoing']);
const DONE = new Set(['completed', 'complete', 'ended', 'finished', 'success', 'succeeded']);
const FAILED = new Set(['failed', 'no answer', 'busy', 'switched off', 'voicemail', 'timeout', 'cancelled', 'canceled', 'rejected', 'unreachable', 'not reachable', 'service unavailable', 'partially failed', 'error']);

export function classifyCallStatus(status) {
  const s = normStatus(status);
  if (!s) return null;
  if (DONE.has(s)) return 'completed';
  if (FAILED.has(s)) return 'failed';
  if (ACTIVE.has(s)) return 'active';
  if (QUEUED.has(s)) return 'queued';
  return 'unknown';
}

function classifyEvent(event) {
  const e = normStatus(event).replace(/\./g, ' ');
  if (!e) return null;
  if (/analysis/.test(e)) return 'completed';
  if (/(fail|no answer|busy|cancel)/.test(e)) return 'failed';
  if (/(complete|ended|finish)/.test(e)) return 'completed';
  if (/(start|ringing|answer|progress|connect)/.test(e)) return 'active';
  if (/(queue|initiat|creat)/.test(e)) return 'queued';
  return null;
}

function asText(v) {
  if (!present(v)) return null;
  if (isObj(v)) {
    const inner = v.text ?? v.value ?? v.label ?? v.result;
    return present(inner) && !isObj(inner) ? String(inner) : JSON.stringify(v);
  }
  if (Array.isArray(v)) return v.map((x) => (isObj(x) ? JSON.stringify(x) : String(x))).join(', ');
  return String(v);
}

function dimensionsFrom(analysis) {
  let raw = null;
  for (const key of ['dimensions', 'custom_dimensions', 'custom', 'customDimensions', 'extracted_data', 'extracted']) {
    if (isObj(analysis[key]) || Array.isArray(analysis[key])) {
      raw = analysis[key];
      break;
    }
  }
  const dims = {};
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!isObj(item)) continue;
      const k = item.key ?? item.name ?? item.label;
      if (present(k)) dims[normKey(k)] = asText(item.value ?? item.result ?? null);
    }
  } else if (isObj(raw)) {
    for (const [k, v] of Object.entries(raw)) dims[normKey(k)] = asText(isObj(v) && 'value' in v ? v.value : v);
  }
  return dims;
}

/** { dimensions, summary, sentiment } or null when the analysis is empty. */
export function normalizeAnalysis(analysis) {
  if (!isObj(analysis)) return null;
  const common = isObj(analysis.common) ? analysis.common : {};
  const dims = dimensionsFrom(analysis);
  const sent = common.overall_sentiment ?? analysis.overall_sentiment ?? analysis.sentiment;
  const result = {
    dimensions: dims,
    summary: asText(dims.gift_summary ?? dims.call_summary ?? common.summary ?? analysis.summary),
    sentiment: asText(isObj(sent) ? sent.label ?? sent.sentiment ?? sent.value : sent),
    callOutcome: asText(dims.call_outcome),
  };
  return Object.keys(dims).length || present(result.summary) ? result : null;
}

function getter(layers) {
  const objs = layers.filter(isObj);
  return (...keys) => {
    for (const o of objs) for (const k of keys) if (present(o[k])) return o[k];
    return undefined;
  };
}

const toNumber = (v) => {
  if (!present(v)) return null;
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

function normalizeSendField(v) {
  if (typeof v === 'boolean') return v ? 'sent' : 'failed';
  const s = String(v).trim().toLowerCase();
  if (['true', 'sent', 'delivered', 'read', 'success', 'succeeded', 'yes', 'ok'].includes(s)) return 'sent';
  if (['false', 'failed', 'error', 'undelivered', 'no'].includes(s)) return 'failed';
  if (['pending', 'queued'].includes(s)) return 'pending';
  return null;
}

export function parseMagickVoicePayload(body, { eventHeader } = {}) {
  const root = isObj(body) ? body : {};
  const ctx = isObj(root.context) ? root.context : isObj(root.data) ? root.data : root;
  const call = isObj(ctx.call) ? ctx.call : isObj(root.call) ? root.call : {};
  const get = getter([call, ctx, root]);
  const callee = [ctx.callee, root.callee, ctx.recipient, root.recipient].find(isObj) || {};
  const metadata = isObj(callee.metadata) ? callee.metadata : isObj(root.metadata) ? root.metadata : {};

  const event = eventHeader || root.event || root.type || root.event_type || null;
  const rawStatus = get('status', 'call_status', 'state');
  const analysisObj = [ctx.analysis, root.analysis, call.call_analysis, ctx.call_analysis, root.call_analysis, call.analysis].find(isObj);
  const whatsappField = get('whatsapp_status', 'whatsapp_sent', 'wa_status');

  return {
    event,
    isAutomationEnvelope: present(root.automation_id) || present(root.run_id) || (present(root.version) && isObj(root.context)),
    mvCallId: get('call_id', 'id', 'core_resource_id') ?? null,
    externalRefId: get('external_ref_id', 'reference_id') ?? metadata.external_ref_id ?? null,
    requestId: metadata.request_id ?? root.request_id ?? null,
    phone: callee.phone ?? get('phone', 'to') ?? null,
    rawStatus: present(rawStatus) ? String(rawStatus) : null,
    statusClass: classifyCallStatus(rawStatus) || classifyEvent(event),
    analysis: normalizeAnalysis(analysisObj),
    recordingUrl: get('recording_url', 'recordingUrl') ?? null,
    talkTimeSeconds: toNumber(get('talk_time_seconds', 'talk_time')),
    whatsappOverride: present(whatsappField) ? normalizeSendField(whatsappField) : null,
  };
}

/** Call-progress stage before analysis is applied. Final statuses never regress. */
export function nextCallStatus(current, statusClass) {
  if (FINAL_STATUSES.has(current)) return current;
  if (statusClass === 'completed') return 'awaiting_analysis';
  if (statusClass === 'failed') return 'call_failed';
  if (statusClass === 'active') return 'call_in_progress';
  if (statusClass === 'queued') return current === 'call_in_progress' ? current : 'call_queued';
  return current;
}
