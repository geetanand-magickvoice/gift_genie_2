import ActionButton from '../../../../components/ActionButton.jsx';
import CopyField from '../../../../components/CopyField.jsx';
import { describeVoiceSettings, getConfig, isPublicHttps, missingMagickVoiceSettings, webhookUrl } from '../../../../lib/config.js';
import { listProducts, listWebhookEvents } from '../../../../lib/db.js';
import { fmtDateTime } from '../../../../lib/format.js';
import { catalogForPrompt } from '../../../../lib/recommend.js';
import { ANALYSIS_DIMENSIONS, CALLEE_METADATA, CALL_SCRIPT, PROMPT_VARIABLES, WHATSAPP_PERSONAL_BODY, WHATSAPP_TEMPLATE } from '../../../../lib/setup-text.js';

export const dynamic = 'force-dynamic';

export default async function Integration() {
  const cfg = getConfig();
  const missing = missingMagickVoiceSettings(cfg);
  const publicOk = isPublicHttps(cfg.publicBaseUrl);
  const events = listWebhookEvents(15);
  const catalog = catalogForPrompt(listProducts());
  const check = (ok, label, detail) => (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <span className={`badge plain ${ok ? 'tone-success' : 'tone-warning'}`}>{ok ? '✓' : '!'}</span>
      <div><div className="strong">{label}</div>{detail && <div className="small muted">{detail}</div>}</div>
    </div>
  );

  return (
    <div className="stack">
      <div>
        <h1>MagickVoice setup</h1>
        <p className="muted mt-4">One call script, one automation (WhatsApp + webhook), and the values in <code>.env</code>.</p>
      </div>

      <section className="card card-body stack">
        <div className="row-between">
          <h3>1 · Connection</h3>
          <ActionButton endpoint="/api/admin/integration/test" className="btn btn-sm btn-primary">Test connection</ActionButton>
        </div>
        <div className="check-list">
          {check(!missing.length, 'API credentials and call script', missing.length ? `Missing in .env: ${missing.join(', ')}` : `${cfg.mv.apiBase} · tenant ${cfg.mv.tenantId.slice(0, 8)}… · prompt ${cfg.mv.promptId}`)}
          {check(true, 'AI quality', describeVoiceSettings())}
          {check(cfg.mv.automationIds.length > 0, 'Automation attached to every call', cfg.mv.automationIds.length ? cfg.mv.automationIds.join(', ') : 'Set MAGICKVOICE_AUTOMATION_IDS after creating the automation in step 3, or WhatsApp won’t be sent.')}
          {check(publicOk, 'Public HTTPS URL for webhooks', publicOk ? cfg.publicBaseUrl : `PUBLIC_BASE_URL is ${cfg.publicBaseUrl}. MagickVoice can only post to public https:// URLs, so results are pulled by polling every ${cfg.schedulerSeconds}s instead. Use a tunnel (ngrok / cloudflared) for webhooks while testing.`)}
          {check(!!cfg.webhookToken || !!cfg.mv.webhookSecret, 'Webhook protected', cfg.webhookToken ? 'WEBHOOK_TOKEN is set' : 'Set WEBHOOK_TOKEN in .env')}
        </div>
        <div className="field">
          <span className="label">Webhook URL (paste into the automation’s Webhook step)</span>
          <CopyField value={webhookUrl(cfg)} />
        </div>
      </section>

      <section className="card card-body stack">
        <h3>2 · Call script “Gift Genie Assistant”</h3>
        <p className="small muted">
          MagickVoice → Call scripts → New. Paste this prompt, add the post-call analysis fields below, save, and put its id in <code>MAGICKVOICE_PROMPT_ID</code>.
        </p>
        <CopyField value={CALL_SCRIPT} multiline rows={14} />
        <div className="grid-2">
          <div>
            <div className="label">Variables Gift Genie sends on each call</div>
            <table className="table mt-8">
              <tbody>{PROMPT_VARIABLES.map(([k, d]) => <tr key={k}><td className="mono">{`{{${k}}}`}</td><td className="small">{d}</td></tr>)}</tbody>
            </table>
          </div>
          <div>
            <div className="label">Current <code>{'{{gift_catalog}}'}</code> ({catalog.split('\n').length} products)</div>
            <pre className="block small" style={{ maxHeight: 220 }}>{catalog}</pre>
          </div>
        </div>
        <div>
          <div className="label">Post-call analysis fields</div>
          <table className="table mt-8">
            <thead><tr><th>Name</th><th>Type</th><th>Instruction</th></tr></thead>
            <tbody>{ANALYSIS_DIMENSIONS.map(([n, t, d]) => <tr key={n}><td className="strong nowrap">{n}</td><td>{t}</td><td className="small">{d}</td></tr>)}</tbody>
          </table>
          <p className="small muted mt-8">
            Gift Genie uses <b>Recommended Product IDs</b> first (unknown or clearly over-budget ids are dropped), then fills up to {cfg.store.maxSuggestions} picks by matching
            Recipient / Occasion / Interests / Budget against product tags.
          </p>
        </div>
      </section>

      <section className="card card-body stack">
        <h3>3 · Automation: WhatsApp the shopper, then notify Gift Genie</h3>
        <ol className="setup">
          <li>MagickVoice → <b>Automations → New automation</b>. Name it “Gift picks → WhatsApp”. <b>Trigger:</b> <i>After analysis is ready</i>.</li>
          <li><b>Workflow condition:</b> <code>call.status</code> <code>=</code> <code>completed</code>, so unanswered calls get no message.</li>
          <li>
            <b>Step 1 · WhatsApp Personal</b> (QR-linked number, free text) <b>or WhatsApp</b> (Business API, approved template). Connection: your WhatsApp connection. <b>To:</b>{' '}
            <code>{'{{callee.phone}}'}</code> (the default).
            <div className="mt-8"><CopyField value={WHATSAPP_PERSONAL_BODY} multiline rows={6} /></div>
            <div className="small muted mt-8">
              Business API: create and get the template <code>{WHATSAPP_TEMPLATE.name}</code> ({WHATSAPP_TEMPLATE.category}) approved under Messaging → Templates. Body: “{WHATSAPP_TEMPLATE.body}”, with{' '}
              {WHATSAPP_TEMPLATE.variables.map(([a, b]) => `${a} = ${b}`).join(', ')}.
            </div>
            <div className="small muted mt-8">
              The products are delivered through <code>{'{{callee.metadata.picks_url}}'}</code>: a login-free page with every pick and its price. When WhatsApp
              builds the link preview, the page fetches the call analysis from MagickVoice if Gift Genie doesn’t have it yet, so the preview already lists the
              products (“Ravi, your 6 gift picks…”). It needs a public <code>PUBLIC_BASE_URL</code>.
            </div>
            <div className="small muted mt-8">
              Optional: to also put the agent’s product names in the message text, run the automation’s <b>Dry-run → A recent run</b>, find the
              “WhatsApp Gift List” analysis value in the context (a one-line “1) name – ₹price · 2) …” list), and add that path as a <code>{'{{…}}'}</code> line. MagickVoice’s docs don’t list the
              analysis paths, so check the dry-run output before you rely on it.
            </div>
          </li>
          <li><b>Step 2 · Webhook:</b> URL = the webhook URL above, method POST, body blank (default JSON envelope). Optional: <b>Generate secret</b> → <code>MAGICKVOICE_WEBHOOK_SECRET</code>.</li>
          <li>Save, copy the automation id into <code>MAGICKVOICE_AUTOMATION_IDS</code>, and restart Gift Genie.</li>
        </ol>
        <p className="small muted">
          Keep WhatsApp <b>before</b> the webhook. When the webhook arrives, the WhatsApp step has already run, so the CRM marks WhatsApp as <b>Sent</b>.
          WhatsApp loading the picks link preview also marks it <b>Sent</b>{' '}
          (<code>MAGICKVOICE_AUTOMATION_SENDS_WHATSAPP=true</code>). If you write a custom webhook body, include <code>{'"whatsapp_status": "sent"'}</code> to report it explicitly.
        </p>
        <div className="small">
          <span className="label">Available as <code>{'{{callee.metadata.*}}'}</code>: </span>
          {CALLEE_METADATA.map((k) => <code key={k} style={{ marginRight: 8 }}>{k}</code>)}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h3>Recent webhook deliveries</h3></div>
        <div className="table-wrap">
          {events.length ? (
            <table className="table">
              <thead><tr><th>Received</th><th>Event</th><th>Matched</th><th>Result</th></tr></thead>
              <tbody>
                {events.map((e, i) => (
                  <tr key={i}>
                    <td className="nowrap">{fmtDateTime(e.at)}</td>
                    <td className="mono small">{e.event || '—'}</td>
                    <td>{e.matched ? <a href={`/admin/requests/${e.requestId}`}>#{e.requestId}</a> : <span className="muted">no</span>}</td>
                    <td className="small">{e.status || ''}{e.whatsapp ? ` · WhatsApp ${e.whatsapp}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">No webhooks received yet.</div>
          )}
        </div>
      </section>
    </div>
  );
}
