import { updateUser } from '../../../../lib/db.js';
import { badRequest, json, readJson, requireUserApi } from '../../../../lib/http.js';
import { RequestError, hydrate, requestSuggestionCall } from '../../../../lib/suggestions.js';
import { normalizePhone } from '../../../../lib/validation.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Shopper approved an AI call → MagickVoice calls them. */
export async function POST(request) {
  const { session, error } = requireUserApi(request);
  if (error) return error;
  const body = await readJson(request);
  if (!body) return badRequest('Invalid request');
  if (body.consent !== true) return badRequest('Please approve the call first.');
  const phone = normalizePhone(body.phone);
  if (!phone) return badRequest('Please enter a valid mobile number.', { errors: { phone: 'Invalid mobile number' } });
  if (body.savePhone) updateUser(session.userId, { phone });
  try {
    const req = await requestSuggestionCall({ userId: session.userId, phone });
    if (req.status === 'trigger_failed') {
      return json({ error: 'We could not start the call. Please try again in a few minutes.', request: hydrate(req) }, 502);
    }
    return json({ ok: true, request: hydrate(req) }, 201);
  } catch (err) {
    if (err instanceof RequestError) return json({ error: err.message }, err.status);
    throw err;
  }
}
