import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ProductArt from '../../../components/ProductArt.jsx';
import ProductCard from '../../../components/ProductCard.jsx';
import { getConfig } from '../../../lib/config.js';
import { getPublicPicks, picksPreviewText } from '../../../lib/suggestions.js';

export const dynamic = 'force-dynamic';

/**
 * Login-free picks page. This is the link the MagickVoice WhatsApp automation sends
 * ({{callee.metadata.picks_url}}). WhatsApp's link preview shows the title and the
 * product list from the Open Graph tags below, so the items appear in the chat itself.
 */
const loadPicks = cache(async (token) => {
  const h = await headers();
  return getPublicPicks(token, { userAgent: h.get('user-agent') || '' });
});

export async function generateMetadata({ params }) {
  const { token } = await params;
  const picks = await loadPicks(token);
  const cfg = getConfig();
  if (!picks) return { title: cfg.store.name, robots: { index: false, follow: false } };
  const title = picks.items.length
    ? `${picks.firstName ? `${picks.firstName}, your` : 'Your'} ${picks.items.length} gift picks from ${cfg.store.name} 🎁`
    : `Your gift picks from ${cfg.store.name}`;
  const description = picksPreviewText(picks);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, siteName: cfg.store.name, type: 'website' },
  };
}

export default async function PublicPicksPage({ params }) {
  const { token } = await params;
  const picks = await loadPicks(token);
  if (!picks) notFound();
  const cfg = getConfig();

  const total = picks.items.reduce((sum, it) => sum + (Number(it.product.price) || 0), 0);

  return (
    <main className="picks-page">
      <section className="picks-hero">
        <div className="container picks-hero-inner">
          <Link href="/" className="picks-brand">🧞 {cfg.store.name}</Link>
          <div className="picks-eyebrow">✨ Hand-picked on your call</div>
          <h1>{picks.firstName ? <>{picks.firstName}, here are your <span>gift picks</span></> : <>Your <span>gift picks</span> are here</>}</h1>
          {picks.summary && <p>{picks.summary}</p>}
          {picks.items.length > 0 && (
            <div className="picks-stats">
              <span><b>{picks.items.length}</b> gifts</span>
              <span><b>₹{Number(picks.items[0] ? Math.min(...picks.items.map((it) => it.product.price || 0)) : 0).toLocaleString('en-IN')}</b> from</span>
              <span><b>₹{total.toLocaleString('en-IN')}</b> for all</span>
            </div>
          )}
        </div>
      </section>

      <div className="container picks-body">
        {picks.items.length > 0 ? (
          <>
            <ol className="picks-list">
              {picks.items.map((it, i) => (
                <li key={it.productId}>
                  <Link href={`/products/${it.product.id}`}>
                    <span className="picks-rank">{i + 1}</span>
                    <ProductArt product={it.product} size="mini" className="big" />
                    <span className="picks-name">{it.product.name}</span>
                    <span className="picks-price">₹{Number(it.product.price).toLocaleString('en-IN')}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <div className="section-head"><h2>Take a closer look</h2></div>
            <div className="product-grid">
              {picks.items.map((it, i) => <ProductCard key={it.productId} product={it.product} pick={it} rank={i + 1} />)}
            </div>
          </>
        ) : (
          <div className="card empty-state">
            <div className="big">⏳</div>
            <p>{picks.shopperText || 'Your picks are not ready yet. Please check back in a minute.'}</p>
          </div>
        )}

        <div className="picks-foot">
          <Link className="btn btn-primary" href={`/suggestions?r=${encodeURIComponent(picks.requestId)}`}>See all my suggestions</Link>
          <Link className="btn" href="/">Browse the store</Link>
        </div>
      </div>
    </main>
  );
}
