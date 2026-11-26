import { getConfig } from './config.js';

/** Normalises an Indian / international number to E.164 (+919876543210). Returns null if invalid. */
export function normalizePhone(raw, countryCode = getConfig().store.countryCode) {
  if (!raw) return null;
  let s = String(raw).trim().replace(/[\s().-]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (!s.startsWith('+')) {
    const digits = s.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) s = `${countryCode}${digits.slice(1)}`;
    else if (digits.length === 12 && countryCode === '+91' && digits.startsWith('91')) s = `+${digits}`;
    else s = `${countryCode}${digits}`;
  }
  if (!/^\+\d{8,15}$/.test(s)) return null;
  if (s.startsWith('+91') && !/^\+91[6-9]\d{9}$/.test(s)) return null;
  return s;
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

export const cleanText = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export { maskPhone } from './format.js';
