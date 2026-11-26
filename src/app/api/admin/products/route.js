import * as db from '../../../../lib/db.js';
import { badRequest, json, readJson, requireAdminApi } from '../../../../lib/http.js';
import { CATEGORIES } from '../../../../lib/seed-products.js';
import { cleanText } from '../../../../lib/validation.js';

export const runtime = 'nodejs';

const list = (v) =>
  [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))].slice(0, 20);

export async function GET(request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;
  return json({ products: db.listProducts({ includeInactive: true }) });
}

/** Create (no id) or update (id) a product. */
export async function POST(request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;
  const b = await readJson(request);
  if (!b) return badRequest('Invalid request');
  const existing = b.id ? db.getProduct(b.id) : null;
  if (b.id && !existing) return badRequest('Unknown product id');

  // Quick toggle
  if (existing && Object.keys(b).length === 2 && 'active' in b) {
    return json({ ok: true, product: db.upsertProduct({ ...existing, active: !!b.active }) });
  }

  const price = Math.round(Number(b.price));
  const mrp = b.mrp ? Math.round(Number(b.mrp)) : price;
  const errors = {};
  const name = cleanText(b.name, 100);
  if (name.length < 3) errors.name = 'Name is required';
  if (!Number.isFinite(price) || price <= 0) errors.price = 'Enter a price';
  if (!CATEGORIES.includes(b.category)) errors.category = 'Pick a category';
  if (Object.keys(errors).length) return badRequest('Please fix the highlighted fields', { errors });

  const product = db.upsertProduct({
    ...(existing || {}),
    id: existing ? existing.id : db.nextProductId(),
    name,
    category: b.category,
    price,
    mrp: Number.isFinite(mrp) && mrp >= price ? mrp : price,
    emoji: cleanText(b.emoji, 8) || '🎁',
    color: /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#f1ecfb',
    imageUrl: /^https?:\/\//.test(b.imageUrl || '') ? cleanText(b.imageUrl, 500) : '',
    description: cleanText(b.description, 400),
    recipients: list(b.recipients),
    occasions: list(b.occasions),
    interests: list(b.interests),
    rating: existing?.rating ?? 4.5,
    active: b.active === undefined ? existing?.active ?? true : !!b.active,
    // Drawn art (the butterfly items) gives way when an admin picks a different emoji.
    art: existing?.art && cleanText(b.emoji, 8) === existing.emoji ? existing.art : undefined,
  });
  return json({ ok: true, product }, existing ? 200 : 201);
}
