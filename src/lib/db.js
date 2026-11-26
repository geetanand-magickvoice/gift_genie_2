/**
 * Small JSON-file database (data/db.json). Each write replaces the file atomically
 * (temp file + rename). All work is synchronous, so read-modify-write cycles can't
 * interleave inside the single Next.js server process. Swap for Postgres/SQLite
 * if you run several instances; the function signatures can stay the same.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getConfig } from './config.js';
import { SEED_PRODUCTS } from './seed-products.js';
import { OLD_SHARED_EMOJI } from './seed-genz.js';

const MAX_WEBHOOK_EVENTS = 1000;

function emptyDb() {
  return {
    version: 1,
    seq: { user: 0, request: 0 },
    users: [],
    products: [],
    requests: [],
    webhookEvents: [],
    processedDeliveries: [],
  };
}

const dbFile = () => path.join(getConfig().dataDir, 'db.json');

function save(db) {
  const file = dbFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, file);
}

function load() {
  const file = dbFile();
  if (!fs.existsSync(file)) {
    const db = emptyDb();
    const ts = now();
    db.products = SEED_PRODUCTS.map((p) => ({ ...p, createdAt: ts, updatedAt: ts }));
    save(db);
    return db;
  }
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const merged = { ...emptyDb(), ...db, seq: { ...emptyDb().seq, ...(db.seq || {}) } };
  // New products added to the seed list (e.g. the Gen Z picks) reach existing stores too.
  // Products already in the store, including ones an admin edited or deactivated, are left alone.
  const have = new Set(merged.products.map((p) => p.id));
  const missing = SEED_PRODUCTS.filter((p) => !have.has(p.id));
  let changed = false;
  if (missing.length) {
    const ts = now();
    merged.products.push(...missing.map((p) => ({ ...p, createdAt: ts, updatedAt: ts })));
    changed = true;
  }
  // Gen Z items first shipped sharing one picture per persona. Give each its own picture,
  // colour and art, but only where the admin has not changed the picture themselves.
  const seedById = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
  for (const p of merged.products) {
    const s = seedById.get(p.id);
    if (!s || p.artVersion >= 2 || !/^GG-1\d{3}$/.test(p.id)) continue;
    if (OLD_SHARED_EMOJI.has(p.emoji)) {
      p.emoji = s.emoji;
      p.color = s.color;
      if (s.art) p.art = s.art;
    }
    p.artVersion = 2;
    changed = true;
  }
  if (changed) save(merged);
  return merged;
}

const read = (fn) => fn(load());
function write(fn) {
  const db = load();
  const result = fn(db);
  save(db);
  return result;
}

export const now = () => new Date().toISOString();
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const publicUser = (u) => {
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  return clone(rest);
};

/* ── Users ─────────────────────────────────────────────── */

export function createUser({ name, email, phone, passwordHash }) {
  return write((db) => {
    const lower = email.toLowerCase();
    if (db.users.some((u) => u.email === lower)) throw Object.assign(new Error('An account with this email already exists.'), { code: 'EXISTS' });
    db.seq.user += 1;
    const user = { id: db.seq.user, name, email: lower, phone, passwordHash, createdAt: now(), updatedAt: now(), lastLoginAt: now() };
    db.users.push(user);
    return publicUser(user);
  });
}

export const findUserWithHashByEmail = (email) =>
  read((db) => clone(db.users.find((u) => u.email === String(email || '').trim().toLowerCase()) || null));

export const getUser = (id) => read((db) => publicUser(db.users.find((u) => u.id === Number(id))));

export function updateUser(id, patch) {
  return write((db) => {
    const u = db.users.find((x) => x.id === Number(id));
    if (!u) return null;
    Object.assign(u, patch, { updatedAt: now() });
    return publicUser(u);
  });
}

export function listUsers() {
  return read((db) =>
    db.users
      .map((u) => {
        const reqs = db.requests.filter((r) => r.userId === u.id);
        const latest = reqs.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
        return {
          ...publicUser(u),
          requestCount: reqs.length,
          suggestionCount: reqs.reduce((n, r) => n + (r.suggestions?.length || 0), 0),
          latestRequest: latest ? { id: latest.id, status: latest.status, createdAt: latest.createdAt } : null,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
}

/* ── Products ──────────────────────────────────────────── */

export const listProducts = ({ includeInactive = false } = {}) =>
  read((db) => clone(db.products.filter((p) => includeInactive || p.active)));

export const getProduct = (id) => read((db) => clone(db.products.find((p) => p.id === String(id).toUpperCase()) || null));

export function upsertProduct(product) {
  return write((db) => {
    const id = String(product.id).toUpperCase();
    const existing = db.products.find((p) => p.id === id);
    if (existing) {
      Object.assign(existing, product, { id, updatedAt: now() });
      return clone(existing);
    }
    const created = { ...product, id, createdAt: now(), updatedAt: now() };
    db.products.push(created);
    return clone(created);
  });
}

export function nextProductId() {
  return read((db) => {
    const max = db.products.reduce((m, p) => Math.max(m, Number(String(p.id).replace(/\D/g, '')) || 0), 100);
    return `GG-${max + 1}`;
  });
}

/* ── Suggestion requests (one AI call each) ────────────── */

export function createRequest(data) {
  return write((db) => {
    db.seq.request += 1;
    const r = {
      id: db.seq.request,
      // Unguessable id for the public picks page sent on WhatsApp (/p/<shareToken>).
      shareToken: crypto.randomBytes(16).toString('base64url'),
      status: 'call_queued',
      mvCallId: null,
      rawStatus: null,
      error: null,
      preferences: null,
      summary: null,
      analysis: null,
      recommendedIds: [],
      suggestions: [],
      whatsapp: { status: 'not_sent', detail: null, at: null },
      recordingUrl: null,
      talkTimeSeconds: null,
      events: [{ at: now(), type: 'requested', text: 'Customer approved an AI call' }],
      createdAt: now(),
      updatedAt: now(),
      completedAt: null,
      ...data,
    };
    db.requests.push(r);
    return clone(r);
  });
}

export function updateRequest(id, patch, event) {
  return write((db) => {
    const r = db.requests.find((x) => x.id === Number(id));
    if (!r) return null;
    Object.assign(r, patch, { updatedAt: now() });
    const events = (Array.isArray(event) ? event : [event]).filter(Boolean);
    if (events.length) r.events = [...(r.events || []), ...events.map((e) => ({ at: now(), ...e }))].slice(-60);
    return clone(r);
  });
}

export const getRequestByShareToken = (token) =>
  read((db) => clone((token && db.requests.find((r) => r.shareToken && r.shareToken === String(token))) || null));

export const getRequest = (id) => read((db) => clone(db.requests.find((r) => r.id === Number(id)) || null));

export function listRequests({ userId } = {}) {
  return read((db) =>
    clone(
      db.requests
        .filter((r) => userId === undefined || r.userId === Number(userId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => ({ ...r, user: publicUser(db.users.find((u) => u.id === r.userId)) })),
    ),
  );
}

const ACTIVE = new Set(['call_queued', 'call_in_progress', 'awaiting_analysis']);
export const listActiveRequests = () => read((db) => clone(db.requests.filter((r) => ACTIVE.has(r.status))));

/** Finds the request a MagickVoice payload belongs to: call id → external ref → request_id metadata → phone. */
export function findRequest({ mvCallId, externalRefId, requestId, phone }) {
  return read((db) => {
    const rs = db.requests;
    let r = (mvCallId && rs.find((x) => x.mvCallId && String(x.mvCallId) === String(mvCallId))) || null;
    if (!r && externalRefId) r = rs.find((x) => x.externalRefId === externalRefId) || null;
    if (!r && requestId) r = rs.find((x) => String(x.id) === String(requestId)) || null;
    if (!r && phone) {
      const digits = String(phone).replace(/\D/g, '').slice(-10);
      r = rs
        .filter((x) => ACTIVE.has(x.status) && String(x.phone).replace(/\D/g, '').slice(-10) === digits)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
    }
    return clone(r);
  });
}

/* ── Webhook bookkeeping ───────────────────────────────── */

export const isDeliveryProcessed = (id) => !!id && read((db) => db.processedDeliveries.includes(id));

export function markDeliveryProcessed(id) {
  if (!id) return;
  write((db) => {
    db.processedDeliveries = [...db.processedDeliveries, id].slice(-2000);
  });
}

export function logWebhookEvent(e) {
  write((db) => {
    db.webhookEvents = [{ at: now(), ...e }, ...db.webhookEvents].slice(0, MAX_WEBHOOK_EVENTS);
  });
}

export const listWebhookEvents = (limit = 20) => read((db) => clone(db.webhookEvents.slice(0, limit)));
