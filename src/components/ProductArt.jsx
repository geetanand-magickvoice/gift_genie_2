import ButterflyArt, { hasButterflyArt } from './ButterflyArt.jsx';

// Darker partner for a product's pastel, used for the lower corner of the gradient.
function deepen(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#d9cff7';
  const n = parseInt(m[1], 16);
  const ch = (shift) => Math.max(0, Math.round(((n >> shift) & 255) * 0.86));
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The picture for a product: its uploaded image, its drawn art (the butterfly items), or
 * its own emoji on its own colour. size: 'card' (default), 'lg' (product page) or 'mini'.
 */
export default function ProductArt({ product, large = false, size, className = '' }) {
  const variant = size || (large ? 'lg' : 'card');
  const base = product.color || '#efe8ff';
  const style = {
    background: `radial-gradient(circle at 22% 18%, rgba(255,255,255,.9), rgba(255,255,255,0) 46%), radial-gradient(circle at 88% 92%, ${deepen(base)}, rgba(255,255,255,0) 60%), ${base}`,
  };
  let inner;
  if (product.imageUrl) inner = <img src={product.imageUrl} alt={product.name} loading="lazy" />;
  else if (hasButterflyArt(product.art)) inner = <ButterflyArt art={product.art} title={product.name} />;
  else
    inner = (
      <>
        {variant !== 'mini' && <span className="art-halo" aria-hidden="true" />}
        <span className="art-emoji" aria-hidden="true">{product.emoji || '🎁'}</span>
      </>
    );
  return (
    <div className={`product-art art-${variant}${className ? ` ${className}` : ''}`} style={style} title={variant === 'mini' ? product.name : undefined}>
      {inner}
    </div>
  );
}
