import Link from 'next/link';
import { StatusBadge } from '../../../../components/Badge.jsx';
import { listUsers } from '../../../../lib/db.js';
import { fmtDateTime } from '../../../../lib/format.js';

export const dynamic = 'force-dynamic';

export default async function Customers() {
  const users = listUsers();
  return (
    <div className="stack">
      <div>
        <h1>Customers</h1>
        <p className="muted mt-4">Everyone who signed up on the store, with their gift-assistant activity.</p>
      </div>
      <div className="card table-wrap">
        {users.length ? (
          <table className="table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Last login</th><th>Calls</th><th>Products suggested</th><th>Latest request</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><div className="cell-title">{u.name}</div><div className="cell-sub">{u.email}</div></td>
                  <td className="nowrap">{u.phone}</td>
                  <td className="nowrap">{fmtDateTime(u.createdAt)}</td>
                  <td className="nowrap">{fmtDateTime(u.lastLoginAt)}</td>
                  <td>{u.requestCount}</td>
                  <td>{u.suggestionCount}</td>
                  <td>{u.latestRequest ? <Link href={`/admin/requests/${u.latestRequest.id}`}><StatusBadge status={u.latestRequest.status} /></Link> : <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">No customers yet.</div>
        )}
      </div>
    </div>
  );
}
