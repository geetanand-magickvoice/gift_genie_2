import Link from 'next/link';
import { CATEGORIES } from '../lib/seed-products.js';
import AskGenieButton from './AskGenieButton.jsx';
import LogoutButton from './LogoutButton.jsx';

export default function StoreHeader({ user, storeName, q = '', activeCategory = '', readyCount = 0, showCategories = true }) {
  return (
    <>
      <header className="store-header">
        <div className="container store-header-inner">
          <Link href="/" className="logo">
            <span className="logo-mark">🎁</span>
            <span>
              {storeName}
              <small>gifts, picked for them</small>
            </span>
          </Link>
          <form className="search" action="/" method="get">
            <input name="q" defaultValue={q} placeholder="Search for gifts, e.g. coffee, anniversary, mom…" aria-label="Search gifts" />
            <button type="submit">Search</button>
          </form>
          <nav className="header-links">
            <AskGenieButton user={user} compact />
            {user ? (
              <>
                <Link href="/suggestions" className="header-link">
                  My suggestions{readyCount > 0 && <span className="count">{readyCount}</span>}
                </Link>
                <span className="header-link hide-sm" style={{ cursor: 'default' }}>Hi, {user.name.split(' ')[0]}</span>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/login" className="header-link">Log in</Link>
                <Link href="/signup" className="header-link hide-sm">Sign up</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {showCategories && (
        <div className="cat-bar">
          <div className="container cat-bar-inner">
            <Link href="/" className={`cat-link${!activeCategory && !q ? ' active' : ''}`}>All gifts</Link>
            {CATEGORIES.map((c) => (
              <Link key={c} href={`/?cat=${encodeURIComponent(c)}`} className={`cat-link${activeCategory === c ? ' active' : ''}`}>
                {c}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
