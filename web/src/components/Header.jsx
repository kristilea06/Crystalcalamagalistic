import { api } from '../api.js';
import { Link, navigate } from '../router.jsx';

export default function Header({ owner, onOwnerChange }) {
  async function signOut() {
    try {
      await api.logout();
    } finally {
      onOwnerChange(false);
      navigate('/');
    }
  }

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link to="/" className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M3 19l6-10 3.5 5.5L15 11l6 8z" fill="currentColor" />
            </svg>
          </span>
          <span className="brand__text">Trail Journal</span>
        </Link>

        <nav className="site-nav">
          {owner ? (
            <>
              <span className="pill pill--owner">Owner</span>
              <Link to="/hikes/new" className="btn btn--small btn--primary">
                Log a hike
              </Link>
              <button type="button" className="btn btn--ghost btn--small" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <span className="pill pill--readonly">Read-only</span>
              <Link to="/login" className="btn btn--small btn--ghost">
                Owner sign in
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
