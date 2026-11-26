'use client';

import { useState } from 'react';

export default function CopyField({ value, multiline = false, rows = 8 }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  if (multiline) {
    return (
      <div className="stack-sm">
        <textarea className="textarea mono" readOnly value={value} rows={rows} onFocus={(e) => e.target.select()} />
        <div><button type="button" className="btn btn-sm" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button></div>
      </div>
    );
  }
  return (
    <div className="copy-field">
      <input className="input" readOnly value={value} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy'}</button>
    </div>
  );
}
