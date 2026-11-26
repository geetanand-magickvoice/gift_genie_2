import Link from 'next/link';
import { notFound } from 'next/navigation';
import AskGenieButton from '../../../components/AskGenieButton.jsx';
import ProductArt from '../../../components/ProductArt.jsx';
import ProductCard from '../../../components/ProductCard.jsx';
import StoreHeader from '../../../components/StoreHeader.jsx';
import { getConfig } from '../../../lib/config.js';
import { getProduct, listProducts } from '../../../lib/db.js';
import { discount, inr } from '../../../lib/format.js';
import { currentUser } from '../../../lib/page-auth.js';

export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product || !product.active) notFound();
  const user = await currentUser();
  const cfg = getConfig();
  const off = discount(product.price, product.mrp);
  const similar = listProducts()
    .filter((p) => p.id !== product.id && (p.category === product.category || p.interests.some((i) => product.interests.includes(i))))
    .slice(0, 5);

  return (
    <>
      <StoreHeader user={user} storeName={cfg.store.name} activeCategory={product.category} />
      <main className="container page">
        <div className="small muted" style={{ marginBottom: 14 }}>
          <Link href="/">Home</Link> › <Link href={`/?cat=${encodeURIComponent(product.category)}`}>{product.category}</Link> › {product.id}
        </div>
        <div className="pd">
          <ProductArt product={product} large />
          <div className="stack">
            <div className="product-cat">{product.category}</div>
            <h1>{product.name}</h1>
            <span className="rating">{product.rating?.toFixed(1)} ★</span>
            <div className="price-row">
              <span className="price" style={{ fontSize: 28 }}>{inr(product.price)}</span>
              {off > 0 && <span className="mrp">{inr(product.mrp)}</span>}
              {off > 0 && <span className="off">{off}% off</span>}
            </div>
            <p style={{ fontSize: 15 }}>{product.description}</p>
            <div className="stack-sm">
              <div className="small strong">Great for</div>
              <div className="tags">{product.recipients.map((t) => <span key={t} className="tag">{t}</span>)}</div>
              <div className="small strong mt-8">Occasions</div>
              <div className="tags">{product.occasions.map((t) => <span key={t} className="tag">{t.replace('-', ' ')}</span>)}</div>
            </div>
            <div className="card card-body" style={{ background: 'var(--primary-soft)', borderColor: '#ddd3fb' }}>
              <div className="strong">Not sure this is the one?</div>
              <p className="small muted mt-4">Genie can call you and suggest gifts that fit the person and your budget.</p>
              <div className="mt-8"><AskGenieButton user={user} /></div>
            </div>
            <div className="small muted">Product code {product.id}</div>
          </div>
        </div>
        {similar.length > 0 && (
          <>
            <div className="section-head"><h2>You may also like</h2></div>
            <div className="product-grid">{similar.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </>
        )}
      </main>
    </>
  );
}
