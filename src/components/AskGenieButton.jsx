'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** "Get gift suggestions from our AI assistant" → consent dialog → MagickVoice call. */
export default function AskGenieButton({ user, compact = false, large = false, autoOpen = false }) {
  const [open, setOpen] = useState(false);
  const label = compact ? '✨ Get gift suggestions' : '✨ Get gift suggestions from our AI assistant';
  const cls = `btn-genie${large ? ' lg' : ''}`;

  useEffect(() => {
    if (autoOpen && user) setOpen(true);
  }, [autoOpen, user]);

  if (!user) {
    return (
      <Link href={`/login?next=${encodeURIComponent('/?ask=1')}`} className={cls}>
        {label}
      </Link>
    );
  }
  return (
    <>
      <button type="button" className={cls} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && createPortal(<ConsentDialog user={user} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function ConsentDialog({ user, onClose }) {
  const router = useRouter();
  const local = String(user.phone || '').replace(/^\+91/, '');
  const [phone, setPhone] = useState(local);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changed = phone.replace(/\D/g, '') !== local.replace(/\D/g, '');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/suggestions/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`, consent, savePhone: changed }),
      });
      const data = await res.json();
      if (res.status === 409) {
        router.push('/suggestions');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Something went wrong');
      router.push(`/suggestions?r=${data.request.id}`);
      router.refresh();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => !busy && onClose()}>
      <form className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="genie-title">
        <div className="modal-hero">
          <h2 id="genie-title">Talk to Genie, our AI gift assistant</h2>
          <p>A quick 2–3 minute call. Tell Genie who the gift is for and we will pick gifts from our store.</p>
        </div>
        <div className="card-body stack">
          <div className="flow">
            <div><span>1</span><p>Genie calls you now on the number below.</p></div>
            <div><span>2</span><p>Chat about the person, the occasion and your budget.</p></div>
            <div><span>3</span><p>Your picks appear under <b>My suggestions</b>, and we send them to you on WhatsApp.</p></div>
          </div>
          <div className="field">
            <label className="label" htmlFor="phone">Call me on</label>
            <div className="phone-input">
              <span>+91</span>
              <input id="phone" className="input" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" required />
            </div>
            {changed && <span className="hint">We will also save this as your number.</span>}
          </div>
          <label className="checkbox-row">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="small">
              I approve a call from {`Gift Genie's`} AI assistant to this number, and a WhatsApp message with my gift suggestions. The call may be recorded to improve suggestions.
            </span>
          </label>
          {error && <div className="alert tone-danger">{error}</div>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={onClose} disabled={busy}>Not now</button>
            <button type="submit" className="btn-genie" disabled={!consent || busy || phone.replace(/\D/g, '').length < 10}>
              {busy ? 'Placing call…' : '📞 Approve & call me'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
