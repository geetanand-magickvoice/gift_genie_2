'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { inr } from '../lib/format.js';
import ProductArt from './ProductArt.jsx';

const EMPTY = { name: '', category: '', price: '', mrp: '', emoji: '🎁', color: '#f1ecfb', imageUrl: '', description: '', recipients: '', occasions: '', interests: '', active: true };
const toForm = (p) => ({ ...p, recipients: p.recipients.join(', '), occasions: p.occasions.join(', '), interests: p.interests.join(', ') });

export default function ProductManager({ initial, categories }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const rows = useMemo(
    () => initial.filter((p) => (!cat || p.category === cat) && (!q || `${p.id} ${p.name}`.toLowerCase().includes(q.toLowerCase()))),
    [initial, q, cat],
  );

  async function toggle(p) {
    await fetch('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, active: !p.active }) });
    router.refresh();
  }

  return (
    <div className="card">
      <div className="chip-row">
        <input className="input" placeholder="Search id or name" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 240, height: 34 }} />
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)} style={{ maxWidth: 220, height: 34 }}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <span className="muted small">{rows.length} of {initial.length} · {initial.filter((p) => p.active).length} active</span>
        <button type="button" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setEditing({ ...EMPTY, category: categories[0] })}>+ Add product</button>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Product</th><th>Category</th><th className="right">Price</th><th>For</th><th>Occasions</th><th>Interests</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} style={{ opacity: p.active ? 1 : 0.55 }}>
                <td>
                  <div className="row" style={{ gap: 10 }}>
                    <ProductArt product={p} size="mini" />
                    <div><div className="cell-title">{p.name}</div><div className="cell-sub mono">{p.id}</div></div>
                  </div>
                </td>
                <td className="small">{p.category}</td>
                <td className="right nowrap"><div className="strong">{inr(p.price)}</div>{p.mrp > p.price && <div className="cell-sub" style={{ textDecoration: 'line-through' }}>{inr(p.mrp)}</div>}</td>
                <td className="small">{p.recipients.join(', ')}</td>
                <td className="small">{p.occasions.join(', ')}</td>
                <td className="small">{p.interests.join(', ')}</td>
                <td>
                  <button type="button" className={`badge ${p.active ? 'tone-success' : 'tone-neutral'}`} style={{ cursor: 'pointer' }} onClick={() => toggle(p)} title="Click to toggle">
                    {p.active ? 'Active' : 'Hidden'}
                  </button>
                </td>
                <td className="right"><button type="button" className="btn btn-sm" onClick={() => setEditing(toForm(p))}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <ProductDialog value={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); router.refresh(); }} />}
    </div>
  );
}

function ProductDialog({ value, categories, onClose, onSaved }) {
  const [f, setF] = useState(value);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setErrors(data.errors || {});
      setError(data.error || 'Could not save');
      return;
    }
    onSaved();
  }

  const input = (k, label, props = {}, hint) => (
    <div className="field">
      <label className="label" htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} className={`input${errors[k] ? ' invalid' : ''}`} value={f[k] ?? ''} onChange={set(k)} {...props} />
      {errors[k] ? <span className="error-text">{errors[k]}</span> : hint && <span className="hint">{hint}</span>}
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="card modal wide" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="card-head"><h2>{f.id ? `Edit ${f.id}` : 'Add product'}</h2><button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>✕</button></div>
        <div className="card-body stack">
          {input('name', 'Name', { required: true })}
          <div className="grid-2">
            <div className="field">
              <label className="label" htmlFor="f-category">Category</label>
              <select id="f-category" className="select" value={f.category} onChange={set('category')}>
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid-2">
              {input('price', 'Price (₹)', { type: 'number', min: 1, required: true })}
              {input('mrp', 'MRP (₹)', { type: 'number', min: 1 })}
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="f-description">Description</label>
            <textarea id="f-description" className="textarea" rows={3} value={f.description} onChange={set('description')} />
          </div>
          {input('recipients', 'Great for', {}, 'Comma-separated: her, him, mom, dad, couple, kids, teen, friend, colleague, grandparent, baby')}
          {input('occasions', 'Occasions', {}, 'birthday, anniversary, wedding, diwali, housewarming, valentine, thank-you, rakhi, christmas, baby-shower, graduation, retirement, farewell')}
          {input('interests', 'Interests', {}, 'tech, fitness, cooking, reading, music, travel, gaming, fashion, wellness, home-decor, gardening, art, coffee, tea, photography, sweets…')}
          <div className="grid-2">
            <div className="grid-2">
              {input('emoji', 'Emoji', { maxLength: 8 })}
              {input('color', 'Tile colour', { type: 'color', style: { padding: 4 } })}
            </div>
            {input('imageUrl', 'Image URL (optional)', { placeholder: 'https://…' })}
          </div>
          <label className="checkbox-row"><input type="checkbox" checked={!!f.active} onChange={set('active')} /> <span>Active (shown in store and sent to the assistant)</span></label>
          {error && <div className="alert tone-danger">{error}</div>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
