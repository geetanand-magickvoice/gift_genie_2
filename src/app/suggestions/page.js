import StoreHeader from '../../components/StoreHeader.jsx';
import SuggestionsClient from '../../components/SuggestionsClient.jsx';
import { getConfig } from '../../lib/config.js';
import { listRequests } from '../../lib/db.js';
import { requireUserPage } from '../../lib/page-auth.js';
import { hydrate } from '../../lib/suggestions.js';

export const dynamic = 'force-dynamic';

export default async function SuggestionsPage({ searchParams }) {
  const sp = await searchParams;
  const r = typeof sp.r === 'string' ? sp.r : '';
  const user = await requireUserPage(`/suggestions${r ? `?r=${encodeURIComponent(r)}` : ''}`);
  const cfg = getConfig();
  const requests = listRequests({ userId: user.id }).map(({ callResponse, callRequest, analysis, ...rest }) => hydrate(rest));
  return (
    <>
      <StoreHeader user={user} storeName={cfg.store.name} readyCount={requests.filter((x) => x.status === 'ready').length} />
      <main className="container page">
        <SuggestionsClient initial={requests} selectedId={r} user={user} agentName={cfg.store.agentName} />
      </main>
    </>
  );
}
