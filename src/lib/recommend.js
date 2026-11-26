/**
 * Turns what the AI agent learned on the call into products from the catalog.
 *
 *   1. Product IDs the agent recommended (analysis dimension "Recommended Product IDs")
 *      are used first, in the agent's order, if they exist and are active.
 *   2. The rest of the list is filled by scoring every active product against the
 *      captured preferences: who it's for, occasion, interests and budget.
 */

const RECIPIENT_WORDS = [
  [/\b(wife|girlfriend|fianc[eé]e|gf|partner|spouse)\b/, ['her', 'couple']],
  [/\b(husband|boyfriend|fianc[eé]|bf)\b/, ['him', 'couple']],
  [/\b(mother|mom|mum|mummy|maa|amma|mother.in.law)\b/, ['mom', 'her']],
  [/\b(father|dad|papa|daddy|appa|father.in.law)\b/, ['dad', 'him']],
  [/\b(parents|in.laws)\b/, ['mom', 'dad', 'couple']],
  [/\b(grand(ma|mother|pa|father|parents?)|nani|dadi|nana|dada)\b/, ['grandparent']],
  [/\b(son|daughter|kid|kids|child|children|nephew|niece|boy|girl)\b/, ['kids']],
  [/\b(teen|teenager)\b/, ['teen']],
  [/\b(baby|newborn|infant)\b/, ['baby']],
  [/\b(sister|sis|aunt|her|she|woman|lady)\b/, ['her']],
  [/\b(brother|bro|uncle|him|he|man|guy)\b/, ['him']],
  [/\b(friend|bestie|buddy|roommate|classmate|cousin|sibling)\b/, ['friend']],
  [/\b(colleague|coworker|co.worker|boss|manager|team|client|employee|teacher|mentor)\b/, ['colleague']],
  [/\b(couple|newlyweds|both of them)\b/, ['couple']],
];

const OCCASION_WORDS = [
  [/birthday|b'?day|bday/, 'birthday'],
  [/anniversary/, 'anniversary'],
  [/wedding|marriage|shaadi|engagement/, 'wedding'],
  [/diwali|deepavali|festival|dhanteras/, 'diwali'],
  [/house.?warming|griha pravesh|new home|new house/, 'housewarming'],
  [/valentine/, 'valentine'],
  [/thank|appreciation|gratitude/, 'thank-you'],
  [/rakhi|raksha bandhan/, 'rakhi'],
  [/christmas|xmas|new year/, 'christmas'],
  [/baby shower|new baby|newborn|godh bharai/, 'baby-shower'],
  [/graduat|convocation|exam|result|new job|promotion/, 'graduation'],
  [/retire/, 'retirement'],
  [/farewell|leaving|goodbye|relocat/, 'farewell'],
];

const INTEREST_WORDS = [
  [/soft.?girl|coquette|butterfl|kawaii|\bcute\b|plush|stuffed|teddy|ribbon|\bbows?\b|pastel|hello kitty|kuromi|cinnamoroll/, 'soft-girl'],
  [/marvel|avenger|spider.?man|iron.?man|groot|\bthor\b|mjolnir|\bmcu\b|superhero|infinity gauntlet/, 'marvel'],
  [/fidget|spinner|beyblade|pop.?it|rubik|speed cube|stunt car/, 'fidget'],
  [/anime|k.?pop|manga|naruto|\bbts\b|otaku|cosplay|photocard/, 'anime'],
  [/sporty|football|volleyball|badminton|skipping/, 'fitness'],
  [/tech|gadget|phone|computer|electronic|smart/, 'tech'],
  [/fitness|\bgym|workout|running|yoga|sport|cycling|cricket/, 'fitness'],
  [/cook|baking|bake|kitchen|chef|food/, 'cooking'],
  [/\bread(ing|er|s)?\b|book|novel|literature/, 'reading'],
  [/music|\bsongs?\b|\bsing(ing|er)?\b|guitar|headphone|podcast/, 'music'],
  [/travel|trip|holiday|wander|backpack/, 'travel'],
  [/gam(e|ing)|playstation|xbox|console/, 'gaming'],
  [/fashion|\bstyl|clothes|\bdress|accessor|\bwatch|\bbags?\b/, 'fashion'],
  [/wellness|\bspa\b|relax|self.care|skincare|meditat|massage|health/, 'wellness'],
  [/decor|interior|home|candle/, 'home-decor'],
  [/garden|plant|flower/, 'gardening'],
  [/\barts?\b|\bartist|paint|\bdraw|craft|pottery|sketch|creative/, 'art'],
  [/coffee/, 'coffee'],
  [/\btea\b|chai/, 'tea'],
  [/photo|camera|instagram/, 'photography'],
  [/sweet|chocolate|dessert|dry.?fruit|mithai|snack/, 'sweets'],
  [/jewel|earring|necklace|bracelet|\brings?\b/, 'jewellery'],
  [/spiritual|puja|pooja|religio|temple|\bgods?\b/, 'spiritual'],
  [/office|\bwork\b|\bdesk|stationery|\bpens?\b|journal/, 'office'],
  [/outdoor|trek|hik|camp|adventure|nature|mountain/, 'outdoor'],
];

const present = (v) => v !== undefined && v !== null && String(v).trim() !== '' && !/^(n\/?a|none|no|nil|nothing|null|not available|not mentioned|unknown|-)\.?$/i.test(String(v).trim());
const lower = (v) => (present(v) ? String(v).toLowerCase() : '');

function collect(text, table) {
  const out = new Set();
  for (const [re, tags] of table) if (re.test(text)) (Array.isArray(tags) ? tags : [tags]).forEach((t) => out.add(t));
  return [...out];
}

function parseAmount(s) {
  const m = /([\d,.]+)\s*(k|thousand|lakh|l)?/i.exec(s);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  const unit = (m[2] || '').toLowerCase();
  if (unit === 'k' || unit === 'thousand') n *= 1000;
  if (unit === 'lakh' || unit === 'l') n *= 100000;
  return Math.round(n);
}

/** "under 2000", "1500-3000", "around 2k", "₹2,500" → { min, max } in rupees (or nulls). */
export function parseBudget(raw) {
  const s = lower(raw).replace(/₹|rs\.?|inr|rupees?/g, ' ');
  if (!s) return { min: null, max: null, text: null };
  const nums = [...s.matchAll(/[\d,.]+\s*(?:k|thousand|lakh|l)?\b/gi)].map((m) => parseAmount(m[0])).filter((n) => n && n >= 50);
  if (!nums.length) return { min: null, max: null, text: String(raw) };
  if (nums.length >= 2 && /-|–|to|between|and/.test(s)) {
    const [a, b] = [Math.min(nums[0], nums[1]), Math.max(nums[0], nums[1])];
    return { min: a, max: b, text: String(raw) };
  }
  const n = nums[0];
  if (/under|below|less|max|upto|up to|within|not more/.test(s)) return { min: null, max: n, text: String(raw) };
  if (/above|over|more than|at least|minimum|min/.test(s)) return { min: n, max: null, text: String(raw) };
  return { min: Math.round(n * 0.6), max: Math.round(n * 1.25), text: String(raw) };
}

/** Normalised preferences from analysis dimensions (keys already snake_cased). */
export function preferencesFromDimensions(dims = {}) {
  const pick = (...keys) => {
    for (const k of keys) if (present(dims[k])) return String(dims[k]).trim();
    return null;
  };
  // Keys from the generic call script and from the Tara bot (gift_genie_v2), e.g.
  // relation_to_caller "partner", budget_band "1000_2000", recipient_age_group "18_24".
  const human = (v) => (v ? v.replace(/_/g, ' ') : v);
  const recipient = human(pick('recipient', 'gift_recipient', 'recipient_relation', 'relationship', 'who_is_the_gift_for', 'relation_to_caller'));
  const occasion = human(pick('occasion', 'gift_occasion', 'event'));
  const budgetRaw = pick('budget', 'gift_budget', 'budget_range', 'price_range', 'budget_band');
  // Tara's bands ('500_1000', '1000_2000') mean "up to" the top of the band; cheaper gifts are fine.
  const budget = budgetRaw ? budgetRaw.replace(/^(\d+)_(\d+)$/, 'up to $2').replace(/_/g, ' ') : null;
  const persona = human(pick('recipient_persona', 'persona'));
  const interests = [pick('interests', 'recipient_interests', 'hobbies', 'likes', 'preferences'), persona].filter(Boolean).join(', ') || null;
  const age = human(pick('recipient_age', 'age', 'age_group', 'recipient_age_group'));
  const gender = lower(pick('recipient_gender_hint', 'recipient_gender', 'gender'));
  const avoid = pick('avoid', 'dislikes', 'exclusions');
  const notes = [pick('notes', 'special_requests', 'additional_notes'), pick('remark')].filter(Boolean).join(' ') || null;

  const recipientTags = collect(String(recipient || '').toLowerCase(), RECIPIENT_WORDS);
  if (/\b(girl|female|woman|her|she)\b/.test(gender)) recipientTags.push('her');
  if (/\b(boy|male|man|him|he)\b/.test(gender)) recipientTags.push('him');
  const ageNum = parseInt((/\d+/.exec(String(age || '')) || [])[0], 10); // "18_24" → 18, not 1824
  if (Number.isFinite(ageNum)) {
    if (ageNum <= 2) recipientTags.push('baby');
    else if (ageNum <= 12) recipientTags.push('kids');
    else if (ageNum <= 19) recipientTags.push('teen');
    else if (ageNum >= 65) recipientTags.push('grandparent');
  }
  // "girlfriend" etc. are adults: drop the 'kids' tag that words like "girl" can add.
  if (Number.isFinite(ageNum) && ageNum >= 18) {
    const i = recipientTags.indexOf('kids');
    if (i >= 0) recipientTags.splice(i, 1);
  }

  return {
    recipient,
    occasion,
    budget,
    interests,
    age,
    avoid,
    notes,
    recipientTags: [...new Set(recipientTags)],
    occasionTags: collect(lower(occasion), OCCASION_WORDS.map(([re, t]) => [re, [t]])),
    interestTags: collect(lower([interests, notes].filter(Boolean).join(' ')), INTEREST_WORDS.map(([re, t]) => [re, [t]])),
    avoidTags: collect(lower(avoid), INTEREST_WORDS.map(([re, t]) => [re, [t]])),
    budgetRange: parseBudget(budget),
    persona,
  };
}

export const hasPreferences = (p) =>
  !!p && (p.recipientTags.length || p.occasionTags.length || p.interestTags.length || p.budgetRange.min || p.budgetRange.max);

/** "GG-104, gg 117; GG-201" → ['GG-104','GG-117','GG-201'] */
export function parseProductIds(raw) {
  if (!present(raw)) return [];
  const text = Array.isArray(raw) ? raw.join(',') : String(raw);
  const ids = [...text.matchAll(/gg[\s_-]?(\d{3,4})/gi)].map((m) => `GG-${m[1]}`);
  return [...new Set(ids)];
}

const STOP = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'for', 'with', 'set', 'pcs', 'style', 'pack', 'kit', 'her', 'his', 'their', 'one', 'some', 'like', 'gift', 'cute', 'small', 'big']);
const SYNONYMS = { necklace: 'pendant', locket: 'pendant', plush: 'plushie', plushy: 'plushie', teddy: 'plushie', soft: 'plushie', tshirt: 'tee', shirt: 'tee', lamp: 'lamp', bulb: 'light', candles: 'candle', clip: 'clip', earphone: 'earbud', earphones: 'earbud', speakers: 'speaker' };
const tokens = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/t-shirt/g, 'tshirt')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w))
    .map((w) => SYNONYMS[w] || w)
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

/** Best catalog product for a gift name said on the call ("Kuromi or Cinnamoroll plushie"), or null. */
export function matchProductByName(name, products) {
  const n = String(name || '').trim().toLowerCase();
  if (n.length < 3 || !present(n)) return null;
  const exact = products.find((p) => p.name.toLowerCase() === n) || products.find((p) => p.name.toLowerCase().includes(n) || n.includes(p.name.toLowerCase()));
  if (exact) return exact;
  const q = [...new Set(tokens(n))];
  if (!q.length) return null;
  let best = null;
  for (const p of products) {
    const pt = new Set(tokens(p.name));
    const hit = q.filter((w) => pt.has(w)).length;
    if (!hit) continue;
    const ratio = hit / q.length;
    const ok = (hit >= 2 && ratio >= 0.5) || (q.length === 1 && hit === 1);
    if (!ok) continue;
    const rank = ratio + hit / (pt.size * 10);
    if (!best || rank > best.rank) best = { p, rank };
  }
  return best?.p || null;
}

/** Gift names from "a | b | c", "a, b and c" or "1) a – ₹499 · 2) b" → catalog ids, in order. */
export function matchProductsByNames(raw, products) {
  if (!present(raw)) return [];
  const parts = String(raw)
    .split(/[|,;\n·]|\band\b|\s\d+\)\s/)
    .map((s) => s.replace(/^\s*\d+[).]\s*/, '').replace(/\s+[–-]\s*₹.*$/, '').trim())
    .filter((s) => s.length > 2);
  const out = [];
  for (const part of parts) {
    const hit = matchProductByName(part, products);
    if (hit && !out.includes(hit.id)) out.push(hit.id);
  }
  return out;
}

function scoreProduct(product, prefs) {
  let score = 0;
  const why = [];
  const overlap = (a = [], b = []) => a.filter((x) => b.includes(x));

  const r = overlap(product.recipients, prefs.recipientTags);
  if (r.length) {
    score += 3 + r.length;
    why.push(`for ${prefs.recipient || r[0]}`);
  } else if (prefs.recipientTags.length) score -= 2;

  const o = overlap(product.occasions, prefs.occasionTags);
  if (o.length) {
    score += 3;
    why.push(`${o[0].replace('-', ' ')} pick`);
  } else if (product.occasions.includes('any')) score += 1;

  const i = overlap(product.interests, prefs.interestTags);
  if (i.length) {
    score += 4 * i.length;
    why.push(`loves ${i.map((t) => TAG_LABELS[t] || t.replace(/-/g, ' ')).join(' & ')}`);
  }
  if (overlap(product.interests, prefs.avoidTags).length) score -= 8;

  const { min, max } = prefs.budgetRange;
  if (max && product.price > max) score -= product.price > max * 1.2 ? 10 : 3;
  else if (min && product.price < min * 0.6) score -= 2;
  else if (min || max) {
    score += 2;
    why.push('within budget');
  }
  score += (product.rating || 4) / 5; // tie-breaker
  return { score, why };
}

/**
 * @returns {Array<{productId, source: 'agent'|'match', reason, score}>}
 */
export function buildSuggestions({ products, agentIds = [], prefs, limit = 6 }) {
  const active = products.filter((p) => p.active);
  const byId = new Map(active.map((p) => [p.id, p]));
  const out = [];
  const used = new Set();

  for (const id of agentIds) {
    const product = byId.get(id);
    if (!product || used.has(id)) continue;
    const { score, why } = prefs ? scoreProduct(product, prefs) : { score: 0, why: [] };
    // An agent pick that is clearly over budget is skipped (the agent may misremember prices).
    if (prefs?.budgetRange?.max && product.price > prefs.budgetRange.max * 1.3) continue;
    out.push({ productId: id, source: 'agent', reason: why.length ? cap(why.join(' · ')) : 'Suggested on your call', score: Math.round(score * 10) / 10 });
    used.add(id);
    if (out.length >= limit) return out;
  }

  if (!prefs || !hasPreferences(prefs)) return out;

  const scored = active
    .filter((p) => !used.has(p.id))
    .map((p) => ({ p, ...scoreProduct(p, prefs) }))
    .sort((a, b) => b.score - a.score);
  let ranked = scored.filter((x) => x.score >= 4);
  // Nothing scored well (e.g. an occasion like "just because" and few tags): still show the
  // closest in-budget gifts instead of an empty list.
  if (!ranked.length && !out.length) {
    const max = prefs.budgetRange.max;
    ranked = scored.filter((x) => x.score > 0 && (!max || x.p.price <= max * 1.1));
  }

  for (const x of ranked) {
    if (out.length >= limit) break;
    out.push({ productId: x.p.id, source: 'match', reason: x.why.length ? cap(x.why.join(' · ')) : 'Matches what you told us', score: Math.round(x.score * 10) / 10 });
  }
  return out;
}

const TAG_LABELS = { 'soft-girl': 'cute, soft-girl things', marvel: 'Marvel', fidget: 'fidget toys', anime: 'anime & K-pop', gaming: 'gaming', office: 'work & desk things', 'home-decor': 'home decor', sweets: 'sweets', outdoor: 'the outdoors', spiritual: 'spiritual things', tech: 'tech' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Compact catalog for the call script ({{gift_catalog}}). One line per active product. */
export function catalogForPrompt(products, { maxLines = 200 } = {}) {
  return products
    .filter((p) => p.active)
    .slice(0, maxLines)
    .map((p) => `${p.id} | ${p.name} | Rs ${p.price} | for: ${p.recipients.join('/')} | occasions: ${p.occasions.join('/')} | interests: ${p.interests.join('/')}`)
    .join('\n');
}
