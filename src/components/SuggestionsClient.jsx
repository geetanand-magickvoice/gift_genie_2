'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { STATUSES } from '../lib/payload.js';
import { fmtDateTime, maskPhone } from '../lib/format.js';
import AskGenieButton from './AskGenieButton.jsx';
import ProductCard from './ProductCard.jsx';
import ProductArt from './ProductArt.jsx';

const ACTIVE = ['call_queued', 'call_in_progress', 'awaiting_analysis'];
const STEP_OF = { trigger_failed: 0, call_queued: 0, call_in_progress: 1, call_failed: 1, awaiting_analysis: 2, ready: 3, no_match: 3 };
const STEPS = [
  ['Call requested', 'Connecting you'],
  ['On call', 'Chat with Genie'],
  ['Picking gifts', 'From your answers'],
  ['Picks ready', 'Here + WhatsApp'],
];

export default function SuggestionsClient({ initial, selectedId, user, agentName }) {
  const [requests, setRequests] = useState(initial);
  const current = useMemo(() => requests.find((r) => String(r.id) === String(selectedId)) || requests[0] || null, [requests, selectedId]);
  const active = requests.some((r) => ACTIVE.includes(r.status));

  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(async () => {
      try {
        const res = await fetch('/api/suggestions/status', { cache: 'no-store' });
        if (res.ok) setRequests((await res.json()).requests);
      } catch {
        /* retry next tick */
      }
    }, 4000);
    return () => clearInterval(t);
  }, [active]);

  if (!current) {
    return (
      <div className="card empty-state">
        <div className="big">🎁</div>
        <h2 style={{ color: 'var(--text)' }}>No suggestions yet</h2>
        <p className="mt-8">Approve a quick call with {agentName}, our AI gift assistant, and your personalised picks will appear here.</p>
        <div className="mt-16"><AskGenieButton user={user} large /></div>
      </div>
    );
  }

  const meta = STATUSES[current.status] || { label: current.status, shopper: '' };
  const step = STEP_OF[current.status] ?? 0;
  const failed = ['call_failed', 'trigger_failed'].includes(current.status);
  const isActive = ACTIVE.includes(current.status);
  const prefs = current.preferences;
  const others = requests.filter((r) => r.id !== current.id);

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row-between">
        <div>
          <h1>My gift suggestions</h1>
          <p className="muted mt-4">Requested {fmtDateTime(current.createdAt)} · call to {maskPhone(current.phone)}</p>
        </div>
        {!isActive && <AskGenieButton user={user} compact />}
      </div>

      <section className="card card-body stack">
        <div className="tracker">
          {STEPS.map(([label, sub], i) => {
            const cls = i < step || (i === step && current.status === 'ready') ? 'done' : i === step ? (failed || current.status === 'no_match' ? 'failed' : 'current') : '';
            return (
              <div key={label} className={`track-step ${cls}`}>
                <div className="track-dot">{cls === 'done' ? '✓' : cls === 'failed' ? '!' : i + 1}</div>
                <div className="track-label">{label}</div>
                <div className="track-sub">{sub}</div>
              </div>
            );
          })}
        </div>
        <div className={`alert ${current.status === 'ready' ? 'tone-success' : failed || current.status === 'no_match' ? 'tone-warning' : 'tone-info'}`}>
          <strong>{meta.label}.</strong> {meta.shopper}
          {isActive && <span className="muted"> This page updates on its own.</span>}
        </div>
        {current.status === 'ready' && (
          <div className="wa-note">
            <span style={{ fontSize: 20 }}>💬</span>
            {current.whatsapp?.status === 'sent'
              ? `We have also sent these picks to WhatsApp on ${maskPhone(current.phone)}.`
              : `We are also sending these picks to WhatsApp on ${maskPhone(current.phone)}.`}
          </div>
        )}
        {(failed || current.status === 'no_match') && (
          <div><AskGenieButton user={user} /></div>
        )}
      </section>

      {prefs && (prefs.recipient || prefs.occasion || prefs.budget || prefs.interests) && (
        <section className="stack-sm">
          <h3>What you told {agentName}</h3>
          <div className="prefs">
            {prefs.recipient && <span className="pref"><b>For</b>{prefs.recipient}</span>}
            {prefs.occasion && <span className="pref"><b>Occasion</b>{prefs.occasion}</span>}
            {prefs.budget && <span className="pref"><b>Budget</b>{prefs.budget}</span>}
            {prefs.interests && <span className="pref"><b>Likes</b>{prefs.interests}</span>}
          </div>
          {current.summary && <p className="muted small">{current.summary}</p>}
        </section>
      )}

      {current.items?.length > 0 && (
        <section>
          <div className="section-head" style={{ marginTop: 0 }}>
            <h2>Picked for you ({current.items.length})</h2>
          </div>
          <div className="product-grid">
            {current.items.map((it, i) => <ProductCard key={it.productId} product={it.product} pick={it} rank={i + 1} />)}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="stack-sm">
          <h3 className="mt-16">Earlier requests</h3>
          <div className="card">
            {others.map((r) => (
              <Link key={r.id} href={`/suggestions?r=${r.id}`} className="row-between" style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', color: 'var(--text)' }}>
                <span>
                  <span className="strong">{fmtDateTime(r.createdAt)}</span>
                  <span className="muted small"> · {r.preferences?.recipient ? `for ${r.preferences.recipient}` : 'gift call'}{r.preferences?.occasion ? `, ${r.preferences.occasion}` : ''}</span>
                </span>
                <span className="row">
                  <span className="mini-products">{(r.items || []).slice(0, 4).map((i) => <ProductArt key={i.productId} product={i.product} size="mini" />)}</span>
                  <span className={`badge tone-${STATUSES[r.status]?.tone || 'neutral'}`}>{STATUSES[r.status]?.label || r.status}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
