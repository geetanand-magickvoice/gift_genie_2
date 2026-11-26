/**
 * Background job (started from src/instrumentation.js): polls MagickVoice for calls that
 * have gone quiet, so suggestions still arrive if a webhook is missed or PUBLIC_BASE_URL
 * is not public (local development).
 */
import { getConfig, missingMagickVoiceSettings } from './config.js';
import * as db from './db.js';
import { syncRequest } from './suggestions.js';

const QUIET_MS = 30000;

async function tick() {
  if (missingMagickVoiceSettings().length) return;
  const cutoff = Date.now() - QUIET_MS;
  for (const r of db.listActiveRequests()) {
    if (!r.mvCallId || new Date(r.updatedAt).getTime() > cutoff) continue;
    try {
      await syncRequest(r.id);
    } catch (err) {
      console.warn('[scheduler] sync', r.id, err.message);
      db.updateRequest(r.id, {}); // bump updatedAt so a failing call isn't hammered
    }
  }
}

export function startScheduler() {
  if (globalThis.__ggScheduler) return;
  const every = getConfig().schedulerSeconds * 1000;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await tick();
    } finally {
      running = false;
    }
  };
  globalThis.__ggScheduler = setInterval(run, every);
  globalThis.__ggScheduler.unref?.();
  console.log(`[scheduler] started (every ${every / 1000}s)`);
}
