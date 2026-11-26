import * as db from '../../../../lib/db.js';
import { json, notFound, requireUserApi } from '../../../../lib/http.js';
import { ACTIVE_STATUSES } from '../../../../lib/payload.js';
import { hydrate, syncRequest } from '../../../../lib/suggestions.js';
import { missingMagickVoiceSettings } from '../../../../lib/config.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const lastSync = globalThis.__ggLastSync || (globalThis.__ggLastSync = new Map());

/** The shopper's requests (latest first). Quiet active calls are refreshed from MagickVoice on demand. */
export async function GET(request) {
  const { session, error } = requireUserApi(request);
  if (error) return error;
  const id = new URL(request.url).searchParams.get('r');
  let list = db.listRequests({ userId: session.userId });
  if (id && !list.some((r) => String(r.id) === id)) return notFound('Request not found');

  const active = list.find((r) => ACTIVE_STATUSES.has(r.status));
  if (active?.mvCallId && !missingMagickVoiceSettings().length) {
    const quietFor = Date.now() - new Date(active.updatedAt).getTime();
    const since = Date.now() - (lastSync.get(active.id) || 0);
    if (quietFor > 20000 && since > 15000) {
      lastSync.set(active.id, Date.now());
      try {
        await syncRequest(active.id);
        list = db.listRequests({ userId: session.userId });
      } catch {
        // webhook / scheduler will catch up
      }
    }
  }
  return json({ requests: list.map(({ callResponse, callRequest, analysis, ...r }) => hydrate(r)) });
}
