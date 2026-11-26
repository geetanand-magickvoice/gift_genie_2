import { json, requireAdminApi } from '../../../../../lib/http.js';
import { fetchCredits } from '../../../../../lib/magickvoice.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;
  try {
    const data = await fetchCredits();
    const balance = data.balance ?? data.credits ?? data.data?.balance ?? null;
    return json({ ok: true, message: balance != null ? `Connected. Credit balance: ${balance}` : 'Connected to MagickVoice.' });
  } catch (err) {
    return json({ ok: false, error: err.message }, 200);
  }
}
