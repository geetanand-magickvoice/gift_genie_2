import ProductManager from '../../../../components/ProductManager.jsx';
import { listProducts } from '../../../../lib/db.js';
import { CATEGORIES } from '../../../../lib/seed-products.js';

export const dynamic = 'force-dynamic';

export default async function Products() {
  const products = listProducts({ includeInactive: true });
  return (
    <div className="stack">
      <div>
        <h1>Products</h1>
        <p className="muted mt-4">
          Active products are shown in the store and sent to the AI assistant as <code>{'{{gift_catalog}}'}</code> on every call. Tags (for / occasions /
          interests) drive the automatic matching after the call.
        </p>
      </div>
      <ProductManager initial={products} categories={CATEGORIES} />
    </div>
  );
}
