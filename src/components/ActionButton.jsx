'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** POSTs to an admin endpoint, shows the result and refreshes the page. */
/** okText may use {status}, {suggestions} or {message} from the JSON response. */
export default function ActionButton({ endpoint, children, className = 'btn btn-sm', okText = '{message}' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  return (
    <span className="row" style={{ gap: 8 }}>
      <button
        type="button"
        className={className}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          try {
            const res = await fetch(endpoint, { method: 'POST' });
            const data = await res.json();
            if (!res.ok || data.ok === false) throw new Error(data.error || 'Failed');
            setMsg({ ok: true, text: okText.replace(/\{(\w+)\}/g, (_, k) => data[k] ?? '').trim() || 'Done' });
            router.refresh();
          } catch (err) {
            setMsg({ ok: false, text: err.message });
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Working…' : children}
      </button>
      {msg && <span className={`small ${msg.ok ? 'muted' : 'error-text'}`}>{msg.text}</span>}
    </span>
  );
}
