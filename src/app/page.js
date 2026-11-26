import AskGenieButton from '../components/AskGenieButton.jsx';
import ProductCard from '../components/ProductCard.jsx';
import StoreHeader from '../components/StoreHeader.jsx';
import { getConfig } from '../lib/config.js';
import { listProducts, listRequests } from '../lib/db.js';
import { currentUser } from '../lib/page-auth.js';

export const dynamic = 'force-dynamic';

const SORTS = {
  popular: (a, b) => b.rating - a.rating,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
};

export default async function Home({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const cat = String(sp.cat || '');
  const sort = SORTS[sp.sort] ? sp.sort : 'popular';
  const user = await currentUser();
  const cfg = getConfig();
  const readyCount = user ? listRequests({ userId: user.id }).filter((r) => r.status === 'ready').length : 0;

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const products = listProducts()
    .filter((p) => !cat || p.category === cat)
    .filter((p) => {
      if (!words.length) return true;
      const hay = [p.name, p.category, p.description, ...p.recipients, ...p.occasions, ...p.interests].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort(SORTS[sort]);

  const qs = (patch) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), sort, ...patch });
    return `/?${u}`;
  };

  return (
    <>
      <StoreHeader user={user} storeName={cfg.store.name} q={q} activeCategory={cat} readyCount={readyCount} />
      <main className="container page">
        {!q && !cat && (
          <section className="genie-hero">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="eyebrow">✨ New · AI gift assistant</div>
              <h1>Not sure what to gift? Let Genie call you.</h1>
              <p>
                Tell our AI assistant who the gift is for, the occasion and your budget on a short call. Your picks show up here and on
                WhatsApp a minute after you hang up.
              </p>
              <div className="mt-16">
                <AskGenieButton user={user} large autoOpen={sp.ask === '1'} />
              </div>
            </div>
            <div className="hero-steps">
              <div className="hero-step"><span>📞</span>Approve a quick call to your number</div>
              <div className="hero-step"><span>💬</span>Chat with Genie about the person</div>
              <div className="hero-step"><span>🎁</span>Get picks on the site + WhatsApp</div>
            </div>
          </section>
        )}

        <div className="section-head">
          <div>
            <h2>{q ? `Results for “${q}”` : cat || 'Popular gifts'}</h2>
            <div className="muted small">{products.length} gifts</div>
          </div>
          <div className="row small">
            <span className="muted">Sort:</span>
            {[['popular', 'Popular'], ['price-asc', 'Price ↑'], ['price-desc', 'Price ↓']].map(([k, l]) => (
              <a key={k} href={qs({ sort: k })} className={`chip${sort === k ? ' active' : ''}`}>{l}</a>
            ))}
          </div>
        </div>

        {products.length ? (
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <div className="card empty-state">
            <div className="big">🔍</div>
            <p>No gifts match that search.</p>
            <div className="mt-16"><AskGenieButton user={user} /></div>
          </div>
        )}
      </main>
      <footer className="site"><div className="container">© {new Date().getFullYear()} {cfg.store.name}. AI calls powered by MagickVoice.</div></footer>
    </>
  );
}
