import { json, requireAdminApi } from '../../../../../../lib/http.js';
import { RequestError, syncRequest } from '../../../../../../lib/suggestions.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  const denied = requireAdminApi(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const r = await syncRequest(id);
    return json({ ok: true, status: r.status, suggestions: r.suggestions.length });
  } catch (err) {
    return json({ error: err.message }, err instanceof RequestError ? err.status : 502);
  }
}
