import Link from 'next/link';
import { discount, inr } from '../lib/format.js';
import ProductArt from './ProductArt.jsx';

export default function ProductCard({ product, pick = null, rank = null }) {
  const off = discount(product.price, product.mrp);
  const outing = product.kind === 'outing' || product.category === 'Hyderabad Outings';
  return (
    <Link href={`/products/${product.id}`} className={`product-card${pick ? ' is-pick' : ''}`}>
      <div className="card-media">
        <ProductArt product={product} />
        {pick && (
          <span className={`pick-tag${pick.source === 'match' ? ' match' : ''}`}>
            {rank ? <b>#{rank}</b> : null}
            {pick.source === 'agent' ? '✨ Genie pick' : 'Good match'}
          </span>
        )}
        {off > 0 && <span className="off-badge">−{off}%</span>}
        <span className="media-chip">{outing ? '📍 Experience' : product.category}</span>
      </div>
      <div className="product-body">
        <div className="product-name">{product.name}</div>
        {pick?.reason && <div className="reason">{pick.reason}</div>}
        <div className="price-row">
          <span className="price">{product.price ? inr(product.price) : 'Free'}</span>
          {off > 0 && <span className="mrp">{inr(product.mrp)}</span>}
          <span className="rating">★ {product.rating?.toFixed(1)}</span>
        </div>
      </div>
      <span className="card-cta" aria-hidden="true">View →</span>
    </Link>
  );
}
