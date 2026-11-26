import { STATUSES, WHATSAPP_STATUSES } from '../lib/payload.js';

export function StatusBadge({ status }) {
  const s = STATUSES[status] || { label: status, tone: 'neutral' };
  const live = ['call_queued', 'call_in_progress', 'awaiting_analysis'].includes(status);
  return <span className={`badge tone-${s.tone}${live ? ' pulse' : ''}`}>{s.label}</span>;
}

export function WhatsappBadge({ whatsapp }) {
  const s = WHATSAPP_STATUSES[whatsapp?.status || 'not_sent'];
  return <span className={`badge tone-${s.tone}`} title={whatsapp?.detail || ''}>{s.label}</span>;
}
