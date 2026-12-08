import { useState } from 'react';
import { api } from '../api.js';
import { Link, navigate } from '../router.jsx';

export default function LoginPage({ onSignedIn, alreadyOwner }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.login(password);
      onSignedIn();
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page page--narrow">
      <div className="gate gate--form">
        <p className="eyebrow">Owner access</p>
        <h1 className="display">Sign in to add hikes.</h1>
        <p>
          Visitors do not need an account: the journal is read-only for everyone else. Signing in unlocks logging,
          editing and deleting entries.
        </p>

        {alreadyOwner ? (
          <p className="muted">
            You are already signed in as the owner. <Link to="/hikes/new">Log a hike</Link> or <Link to="/">browse the journal</Link>.
          </p>
        ) : (
          <form className="gate__form" onSubmit={handleSubmit}>
            <label htmlFor="password">Owner password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
            {error ? <p className="form-error">{error}</p> : null}
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}

        <Link to="/" className="back-link">
          ← Back to the journal
        </Link>
      </div>
    </div>
  );
}
