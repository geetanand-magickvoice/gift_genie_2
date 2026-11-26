import Link from 'next/link';
import { notFound } from 'next/navigation';
import ActionButton from '../../../../../components/ActionButton.jsx';
import AutoRefresh from '../../../../../components/AutoRefresh.jsx';
import { StatusBadge, WhatsappBadge } from '../../../../../components/Badge.jsx';
import { magickVoiceCallUrl } from '../../../../../lib/config.js';
import { getRequest, getUser, listRequests } from '../../../../../lib/db.js';
import { fmtDateTime, fmtDuration, inr } from '../../../../../lib/format.js';
import { ACTIVE_STATUSES } from '../../../../../lib/payload.js';
import { hydrate } from '../../../../../lib/suggestions.js';
import ProductArt from '../../../../../components/ProductArt.jsx';

export const dynamic = 'force-dynamic';

export default async function RequestDetail({ params }) {
  const { id } = await params;
  const req = hydrate(getRequest(id));
  if (!req) notFound();
  const user = getUser(req.userId);
  const p = req.preferences;
  const mvUrl = magickVoiceCallUrl(req.mvCallId);
  const history = listRequests({ userId: req.userId }).filter((r) => r.id !== req.id);
  const dims = req.analysis?.dimensions || {};

  return (
    <div className="stack">
      <AutoRefresh enabled={ACTIVE_STATUSES.has(req.status)} seconds={4} />
      <div className="small"><Link href="/admin">← All requests</Link></div>
      <div className="row-between">
        <div>
          <h1>{user?.name || 'Unknown customer'} <span className="muted" style={{ fontWeight: 500 }}>· request #{req.id}</span></h1>
          <p className="muted mt-4">Requested {fmtDateTime(req.createdAt)} · call to {req.phone}</p>
        </div>
        <div className="row wrap">
          <StatusBadge status={req.status} />
          {req.mvCallId && <ActionButton endpoint={`/api/admin/requests/${req.id}/sync`} okText="Synced: {status}">Sync from MagickVoice</ActionButton>}
          {req.analysis && <ActionButton endpoint={`/api/admin/requests/${req.id}/recompute`} okText="{suggestions} products">Recompute picks</ActionButton>}
          {mvUrl && <a className="btn btn-sm" href={mvUrl} target="_blank" rel="noreferrer">Open in MagickVoice ↗</a>}
        </div>
      </div>
      {req.error && <div className="alert tone-danger"><strong>MagickVoice error:</strong> {req.error}</div>}

      <div className="detail-grid">
        <div className="stack">
          <section className="card card-body">
            <h3>Customer</h3>
            <dl className="kv mt-16">
              <dt>Name</dt><dd>{user?.name}</dd>
              <dt>Email</dt><dd>{user?.email}</dd>
              <dt>Account phone</dt><dd>{user?.phone}</dd>
              <dt>Called on</dt><dd>{req.phone}</dd>
              <dt>Customer since</dt><dd>{fmtDateTime(user?.createdAt)}</dd>
              <dt>Other requests</dt>
              <dd>{history.length ? history.map((h) => <div key={h.id}><Link href={`/admin/requests/${h.id}`}>#{h.id}</Link> <span className="small muted">{fmtDateTime(h.createdAt)} · {h.status}</span></div>) : '—'}</dd>
            </dl>
          </section>
          <section className="card card-body">
            <h3>Call</h3>
            <dl className="kv mt-16">
              <dt>MagickVoice id</dt><dd className="mono">{req.mvCallId || '—'}</dd>
              <dt>Raw status</dt><dd>{req.rawStatus || '—'}</dd>
              <dt>Talk time</dt><dd>{fmtDuration(req.talkTimeSeconds)}</dd>
              <dt>Recording</dt><dd>{req.recordingUrl ? <a href={req.recordingUrl} target="_blank" rel="noreferrer">Listen ↗</a> : '—'}</dd>
              <dt>WhatsApp</dt><dd><WhatsappBadge whatsapp={req.whatsapp} /> <span className="small muted">{req.whatsapp?.detail}</span></dd>
              <dt>Reference</dt><dd className="mono small">{req.externalRefId}</dd>
            </dl>
          </section>
          <section className="card card-body">
            <h3>Timeline</h3>
            <div className="timeline mt-8">
              {[...(req.events || [])].reverse().map((e, i) => (
                <div key={i} className="timeline-item">
                  <span className={`timeline-dot ${e.type}`} />
                  <div>
                    <div>{e.text}</div>
                    <div className="small muted">{fmtDateTime(e.at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="card card-body">
            <h3>What the shopper told the assistant</h3>
            {p ? (
              <>
                <dl className="kv mt-16">
                  <dt>Gift for</dt><dd>{p.recipient || '—'} {p.age && <span className="muted">({p.age})</span>}</dd>
                  <dt>Occasion</dt><dd>{p.occasion || '—'}</dd>
                  <dt>Budget</dt><dd>{p.budget || '—'} {(p.budgetRange?.min || p.budgetRange?.max) && <span className="small muted">→ {inr(p.budgetRange.min || 0)} – {p.budgetRange.max ? inr(p.budgetRange.max) : 'any'}</span>}</dd>
                  <dt>Interests</dt><dd>{p.interests || '—'}</dd>
                  <dt>Avoid</dt><dd>{p.avoid || '—'}</dd>
                  <dt>Matched tags</dt>
                  <dd className="tags">{[...p.recipientTags, ...p.occasionTags, ...p.interestTags].map((t) => <span key={t} className="tag">{t}</span>)}</dd>
                </dl>
                {req.summary && <p className="mt-16">{req.summary}</p>}
              </>
            ) : (
              <p className="muted mt-8">Appears after the call when MagickVoice’s post-call analysis is ready.</p>
            )}
          </section>
          <section className="card card-body">
            <div className="row-between">
              <h3>Suggested products ({req.items.length})</h3>
              {req.recommendedIds?.length > 0 && <span className="small muted">Agent named: {req.recommendedIds.join(', ')}</span>}
            </div>
            {req.items.length ? (
              <div className="sugg-list mt-16">
                {req.items.map((it, i) => (
                  <div key={it.productId} className="sugg-item">
                    <ProductArt product={it.product} size="mini" className="big" />
                    <div>
                      <div className="strong">{i + 1}. {it.product.name} <span className="muted small mono">{it.productId}</span></div>
                      <div className="small muted">{it.reason}</div>
                    </div>
                    <div className="right">
                      <div className="strong">{inr(it.product.price)}</div>
                      <span className={`badge plain ${it.source === 'agent' ? 'tone-info' : 'tone-neutral'}`}>{it.source === 'agent' ? 'Agent pick' : 'Matched'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted mt-8">{req.status === 'no_match' ? 'The analysis had no usable preferences or product ids.' : 'None yet.'}</p>
            )}
          </section>
          <section className="card card-body stack-sm">
            <h3>Raw data</h3>
            {Object.keys(dims).length > 0 && (
              <details className="raw" open>
                <summary>Analysis dimensions</summary>
                <pre>{JSON.stringify(dims, null, 2)}</pre>
              </details>
            )}
            <details className="raw">
              <summary>Call request sent to MagickVoice</summary>
              <pre>{JSON.stringify(req.callRequest || null, null, 2)}</pre>
            </details>
            <details className="raw">
              <summary>MagickVoice response</summary>
              <pre>{JSON.stringify(req.callResponse || null, null, 2)}</pre>
            </details>
          </section>
        </div>
      </div>
    </div>
  );
}
