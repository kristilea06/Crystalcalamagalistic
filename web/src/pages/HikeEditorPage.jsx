import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link, navigate } from '../router.jsx';
import HikeForm from '../components/HikeForm.jsx';

function OwnerGate() {
  return (
    <div className="page page--narrow">
      <div className="gate">
        <p className="eyebrow">Owner only</p>
        <h1 className="display">Only the journal owner can add hikes.</h1>
        <p>
          Everyone else can read the journal read-only. If you are the owner, sign in to log a hike.
        </p>
        <div className="gate__actions">
          <Link to="/login" className="btn btn--primary">
            Owner sign in
          </Link>
          <Link to="/" className="btn btn--ghost">
            Back to the journal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function HikeEditorPage({ mode, hikeId, owner }) {
  const [state, setState] = useState({
    status: mode === 'edit' ? 'loading' : 'ready',
    hike: null,
    error: '',
  });

  useEffect(() => {
    if (mode !== 'edit') return undefined;
    let alive = true;
    api
      .getHike(hikeId)
      .then((data) => {
        if (alive) setState({ status: 'ready', hike: data.hike, error: '' });
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', hike: null, error: error.message });
      });
    return () => {
      alive = false;
    };
  }, [mode, hikeId]);

  if (owner === null) {
    return (
      <div className="page page--narrow">
        <p className="mono-label">Checking access…</p>
      </div>
    );
  }

  if (!owner) return <OwnerGate />;

  if (state.status === 'loading') {
    return (
      <div className="page page--narrow">
        <p className="mono-label">Loading hike…</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="page page--narrow">
        <Link to="/" className="back-link">
          ← All hikes
        </Link>
        <div className="empty">
          <h2>Hike not found</h2>
          <p>{state.error}</p>
        </div>
      </div>
    );
  }

  async function handleSubmit(values) {
    const data = mode === 'create' ? await api.createHike(values) : await api.updateHike(hikeId, values);
    navigate(`/hike/${data.hike.id}`);
  }

  return (
    <div className="page page--narrow">
      <Link to={mode === 'edit' ? `/hike/${hikeId}` : '/'} className="back-link">
        ← {mode === 'edit' ? 'Back to hike' : 'All hikes'}
      </Link>
      <p className="eyebrow">{mode === 'edit' ? 'Edit entry' : 'New entry'}</p>
      <h1 className="display page__title">{mode === 'edit' ? 'Edit this hike' : 'Log a hike'}</h1>
      <p className="page__intro">
        {mode === 'edit'
          ? 'Update the details of this entry. Changes are visible to everyone with the link.'
          : 'Add the details of the day. Only you can submit entries.'}
      </p>

      <div className="form-card">
        <HikeForm
          initial={state.hike}
          onSubmit={handleSubmit}
          submitLabel={mode === 'edit' ? 'Save changes' : 'Add hike'}
        />
      </div>
    </div>
  );
}
