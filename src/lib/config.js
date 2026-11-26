import path from 'node:path';

function env(key, fallback = '') {
  const value = process.env[key];
  return value === undefined || value === null || String(value).trim() === '' ? fallback : String(value).trim();
}

const bool = (key, fallback) => {
  const v = env(key, fallback ? 'true' : 'false').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
};

function num(key, fallback) {
  const n = Number(env(key, String(fallback)));
  return Number.isFinite(n) ? n : fallback;
}

const stripSlash = (u) => u.replace(/\/+$/, '');

/** Reads configuration from the environment on every call, so .env edits apply after a restart. */
export function getConfig() {
  return {
    mv: {
      apiBase: stripSlash(env('MAGICKVOICE_API_BASE_URL', 'https://staging.appi.magickvoice.com')),
      appBase: stripSlash(env('MAGICKVOICE_APP_URL', 'https://staging.app.magickvoice.com')),
      apiKey: env('MAGICKVOICE_API_KEY'),
      tenantId: env('MAGICKVOICE_TENANT_ID'),
      accountId: env('MAGICKVOICE_ACCOUNT_ID'),
      promptId: env('MAGICKVOICE_PROMPT_ID'),
      callerId: env('MAGICKVOICE_CALLER_ID'),
      pipeline: env('MAGICKVOICE_AI_PIPELINE', 'platinum').toLowerCase(),
      platinum: {
        voice: env('MAGICKVOICE_PLATINUM_VOICE', env('MAGICKVOICE_VOICE')),
        language: env('MAGICKVOICE_PLATINUM_LANGUAGE', env('MAGICKVOICE_LANGUAGE')),
      },
      custom: {
        voiceStackId: env('MAGICKVOICE_CUSTOM_VOICE_STACK_ID'),
        voice: env('MAGICKVOICE_CUSTOM_VOICE'),
        language: env('MAGICKVOICE_CUSTOM_LANGUAGE'),
      },
      enableRecording: bool('MAGICKVOICE_ENABLE_RECORDING', true),
      machineDetection: bool('MAGICKVOICE_MACHINE_DETECTION', false),
      automationIds: env('MAGICKVOICE_AUTOMATION_IDS')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      sendCallWebhook: bool('MAGICKVOICE_SEND_CALL_WEBHOOK', true),
      webhookSecret: env('MAGICKVOICE_WEBHOOK_SECRET'),
      // true = the automation's WhatsApp step runs before its Webhook step, so an automation
      // webhook delivery means the WhatsApp message has gone out.
      automationSendsWhatsapp: bool('MAGICKVOICE_AUTOMATION_SENDS_WHATSAPP', true),
    },
    publicBaseUrl: stripSlash(env('PUBLIC_BASE_URL', 'http://localhost:3000')),
    webhookToken: env('WEBHOOK_TOKEN'),
    admin: { email: env('ADMIN_EMAIL'), password: env('ADMIN_PASSWORD') },
    sessionSecret: env('SESSION_SECRET'),
    store: {
      name: env('STORE_NAME', 'Gift Genie'),
      agentName: env('AGENT_NAME', 'Genie'),
      countryCode: env('DEFAULT_COUNTRY_CODE', '+91'),
      maxSuggestions: Math.min(12, Math.max(3, num('MAX_SUGGESTIONS', 6))),
      maxRequestsPerDay: Math.max(1, num('MAX_CALL_REQUESTS_PER_DAY', 5)),
    },
    dataDir: env('DATA_DIR') || path.join(process.cwd(), 'data'),
    schedulerSeconds: Math.max(15, num('SCHEDULER_INTERVAL_SECONDS', 30)),
    analysisTimeoutMinutes: Math.max(1, num('ANALYSIS_TIMEOUT_MINUTES', 10)),
  };
}

/** Where the shopper's suggestion list lives (sent to MagickVoice so WhatsApp can link to it). */
export function suggestionsUrl(requestId, cfg = getConfig()) {
  return `${cfg.publicBaseUrl}/suggestions${requestId ? `?r=${encodeURIComponent(requestId)}` : ''}`;
}

/** Public, login-free page with the shopper's picks. This is the link the WhatsApp automation sends. */
export function picksUrl(shareToken, cfg = getConfig()) {
  return `${cfg.publicBaseUrl}/p/${encodeURIComponent(shareToken)}`;
}

export function webhookUrl(cfg = getConfig()) {
  const base = `${cfg.publicBaseUrl}/api/webhooks/magickvoice`;
  return cfg.webhookToken ? `${base}?token=${encodeURIComponent(cfg.webhookToken)}` : base;
}

/** MagickVoice only delivers to public https:// endpoints. */
export function isPublicHttps(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (['localhost', '127.0.0.1', '0.0.0.0', '::1'].includes(host)) return false;
    if (host.endsWith('.local') || host.endsWith('.localhost')) return false;
    if (/^(10|127)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export const isCustomPipeline = (p) => p === 'custom' || p === 'cascade';

export function activeVoiceSettings(cfg = getConfig()) {
  if (isCustomPipeline(cfg.mv.pipeline)) {
    return { pipeline: cfg.mv.pipeline, isCustom: true, voiceStackId: cfg.mv.custom.voiceStackId, voice: cfg.mv.custom.voice, language: cfg.mv.custom.language };
  }
  return { pipeline: cfg.mv.pipeline, isCustom: false, voiceStackId: null, voice: cfg.mv.platinum.voice, language: cfg.mv.platinum.language };
}

export function describeVoiceSettings(v = activeVoiceSettings()) {
  const parts = [v.pipeline ? v.pipeline[0].toUpperCase() + v.pipeline.slice(1) : '—'];
  if (v.isCustom) parts.push(v.voiceStackId ? `stack ${v.voiceStackId.slice(0, 8)}` : 'no voice stack');
  parts.push(v.voice ? `voice ${v.voice}` : 'default voice');
  parts.push(v.language || 'default language');
  return parts.join(' · ');
}

export function missingMagickVoiceSettings(cfg = getConfig()) {
  const missing = [];
  if (!cfg.mv.apiKey) missing.push('MAGICKVOICE_API_KEY');
  if (!cfg.mv.tenantId) missing.push('MAGICKVOICE_TENANT_ID');
  if (!cfg.mv.accountId) missing.push('MAGICKVOICE_ACCOUNT_ID');
  if (!cfg.mv.promptId) missing.push('MAGICKVOICE_PROMPT_ID');
  if (!cfg.mv.callerId) missing.push('MAGICKVOICE_CALLER_ID');
  if (isCustomPipeline(cfg.mv.pipeline) && !cfg.mv.custom.voiceStackId) missing.push('MAGICKVOICE_CUSTOM_VOICE_STACK_ID');
  return missing;
}

export function magickVoiceCallUrl(mvCallId, cfg = getConfig()) {
  if (!mvCallId || !cfg.mv.tenantId || !cfg.mv.accountId) return null;
  return `${cfg.mv.appBase}/t/${cfg.mv.tenantId}/a/${cfg.mv.accountId}/app/calls/${mvCallId}`;
}
