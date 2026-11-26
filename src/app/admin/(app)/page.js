import Link from 'next/link';
import AutoRefresh from '../../../components/AutoRefresh.jsx';
import { StatusBadge, WhatsappBadge } from '../../../components/Badge.jsx';
import { describeVoiceSettings, missingMagickVoiceSettings } from '../../../lib/config.js';
import { getProduct, listRequests, listUsers } from '../../../lib/db.js';
import { fmtDateTime, maskPhone, timeAgo } from '../../../lib/format.js';
import { ACTIVE_STATUSES } from '../../../lib/payload.js';
import ProductArt from '../../../components/ProductArt.jsx';

export const dynamic = 'force-dynamic';

const FILTERS = [
  ['all', 'All', () => true],
  ['active', 'In progress', (r) => ACTIVE_STATUSES.has(r.status)],
  ['ready', 'Suggestions ready', (r) => r.status === 'ready'],
  ['review', 'Needs review', (r) => r.status === 'no_match'],
  ['failed', 'Not connected', (r) => r.status === 'call_failed' || r.status === 'trigger_failed'],
  ['wa_pending', 'WhatsApp unconfirmed', (r) => r.status === 'ready' && r.whatsapp?.status !== 'sent'],
];

export default async function Dashboard({ searchParams }) {
  const sp = await searchParams;
  const filter = FILTERS.find(([k]) => k === sp.status) || FILTERS[0];
  const q = String(sp.q || '').trim().toLowerCase();
  const all = listRequests();
  const users = listUsers();
  const missing = missingMagickVoiceSettings();

  const rows = all
    .filter(filter[2])
    .filter((r) => !q || [r.user?.name, r.user?.email, r.phone, r.preferences?.recipient, r.preferences?.occasion].join(' ').toLowerCase().includes(q));

  const connected = all.filter((r) => ['awaiting_analysis', 'ready', 'no_match'].includes(r.status)).length;
  const stats = [
    ['Customers', users.length, `${users.filter((u) => u.requestCount).length} used Genie`],
    ['Calls requested', all.length, `${all.filter((r) => ACTIVE_STATUSES.has(r.status)).length} in progress`],
    ['Connected', connected, all.length ? `${Math.round((connected / all.length) * 100)}% of requests` : '—'],
    ['Suggestions ready', all.filter((r) => r.status === 'ready').length, `${all.reduce((n, r) => n + (r.suggestions?.length || 0), 0)} products suggested`],
    ['WhatsApp sent', all.filter((r) => r.whatsapp?.status === 'sent').length, 'via MagickVoice automation'],
    ['Not connected', all.filter((r) => r.status === 'call_failed' || r.status === 'trigger_failed').length, 'no answer / failed'],
  ];

  return (
    <div className="stack">
      <AutoRefresh enabled={all.some((r) => ACTIVE_STATUSES.has(r.status))} seconds={5} />
      <div className="row-between">
        <div>
          <h1>Gift suggestion requests</h1>
          <p className="muted mt-4">Every “Get gift suggestions” call: status, what the shopper said, the products we suggested and the WhatsApp follow-up.</p>
        </div>
        <span className="badge plain tone-neutral">{describeVoiceSettings()}</span>
      </div>
      {missing.length > 0 && (
        <div className="alert tone-warning">
          MagickVoice is not fully configured (missing {missing.join(', ')}). Shoppers can’t request calls until it is. See <Link href="/admin/integration">MagickVoice setup</Link>.
        </div>
      )}
      <div className="stats">
        {stats.map(([label, value, foot]) => (
          <div key={label} className="card stat">
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
            <div className="stat-foot">{foot}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <form className="chip-row" action="/admin" method="get">
          {FILTERS.map(([k, label, fn]) => (
            <Link key={k} href={`/admin?status=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className={`chip${filter[0] === k ? ' active' : ''}`}>
              {label} <strong>{all.filter(fn).length}</strong>
            </Link>
          ))}
          <input type="hidden" name="status" value={filter[0]} />
          <input className="input" name="q" defaultValue={q} placeholder="Search name, email, phone, recipient…" style={{ marginLeft: 'auto', maxWidth: 280, height: 34 }} />
        </form>
        <div className="table-wrap">
          {rows.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Gift for</th>
                  <th>Suggested</th>
                  <th>WhatsApp</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="cell-title">{r.user?.name || '—'}</div>
                      <div className="cell-sub">{maskPhone(r.phone)} · {r.user?.email}</div>
                    </td>
                    <td className="nowrap">
                      <div>{fmtDateTime(r.createdAt)}</div>
                      <div className="cell-sub">{timeAgo(r.updatedAt)}</div>
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      {r.preferences ? (
                        <>
                          <div>{[r.preferences.recipient, r.preferences.occasion].filter(Boolean).join(' · ') || '—'}</div>
                          <div className="cell-sub">{r.preferences.budget || ''}</div>
                        </>
                      ) : <span className="muted">—</span>}
                    </td>
                    <td>
                      {r.suggestions?.length ? (
                        <div className="row" style={{ gap: 8 }}>
                          <div className="mini-products">
                            {r.suggestions.slice(0, 4).map((s) => {
                              const p = getProduct(s.productId);
                              return p ? <ProductArt key={s.productId} product={p} size="mini" /> : null;
                            })}
                          </div>
                          <span className="small muted">{r.suggestions.length}</span>
                        </div>
                      ) : <span className="muted">—</span>}
                    </td>
                    <td><WhatsappBadge whatsapp={r.whatsapp} /></td>
                    <td className="right"><Link href={`/admin/requests/${r.id}`} className="btn btn-sm">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">No requests {filter[0] !== 'all' ? 'in this view' : 'yet. They appear here when a shopper approves a call.'}</div>
          )}
        </div>
      </div>
    </div>
  );
}
