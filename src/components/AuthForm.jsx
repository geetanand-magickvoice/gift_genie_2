'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AuthForm({ mode = 'login', next = '/', endpoint, title, subtitle }) {
  const router = useRouter();
  const signup = mode === 'signup';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const res = await fetch(endpoint || (signup ? '/api/auth/signup' : '/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors || {});
        throw new Error(data.error || 'Something went wrong');
      }
      router.push(next.startsWith('/') ? next : '/');
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const field = (k, label, props = {}) => (
    <div className="field">
      <label className="label" htmlFor={k}>{label}</label>
      <input id={k} className={`input${errors[k] ? ' invalid' : ''}`} value={form[k]} onChange={set(k)} required {...props} />
      {errors[k] && <span className="error-text">{errors[k]}</span>}
    </div>
  );

  return (
    <form className="card auth-card" onSubmit={submit}>
      <div className="card-body stack">
        <div>
          <h1 style={{ fontSize: 22 }}>{title}</h1>
          {subtitle && <p className="muted mt-4">{subtitle}</p>}
        </div>
        {signup && field('name', 'Full name', { autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
        {signup && field('phone', 'Mobile number', { inputMode: 'tel', autoComplete: 'tel', placeholder: '98765 43210' })}
        {field('password', 'Password', { type: 'password', autoComplete: signup ? 'new-password' : 'current-password', minLength: signup ? 8 : undefined })}
        {error && <div className="alert tone-danger">{error}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
        {!endpoint && (
          <p className="small muted" style={{ textAlign: 'center' }}>
            {signup ? 'Already have an account? ' : 'New to Gift Genie? '}
            <Link href={`/${signup ? 'login' : 'signup'}?next=${encodeURIComponent(next)}`}>{signup ? 'Log in' : 'Create an account'}</Link>
          </p>
        )}
      </div>
    </form>
  );
}
