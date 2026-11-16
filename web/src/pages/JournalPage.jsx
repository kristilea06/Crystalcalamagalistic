import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link } from '../router.jsx';
import FeaturedHike from '../components/FeaturedHike.jsx';
import HikeCard from '../components/HikeCard.jsx';
import StatsBar from '../components/StatsBar.jsx';
import ShareButton from '../components/ShareButton.jsx';
import TrailGlyph from '../components/TrailGlyph.jsx';

function ReadOnlyNote({ ownerKnown }) {
  return (
    <aside className="readonly-note">
      <span className="readonly-note__dot" aria-hidden="true" />
      <div>
        <strong>Read-only view.</strong> Anyone with this link can read the journal.
        {ownerKnown ? (
          <>
            {' '}
            Adding, editing and deleting hikes is limited to the owner — <Link to="/login">sign in</Link> if that is you.
          </>
        ) : null}
      </div>
      <ShareButton url={window.location.origin + '/'} label="Copy share link" variant="btn--quiet" />
    </aside>
  );
}

export default function JournalPage({ owner }) {
  const [state, setState] = useState({ status: 'loading', hikes: [], error: '' });

  useEffect(() => {
    let alive = true;
    api
      .listHikes()
      .then((data) => {
        if (alive) setState({ status: 'ready', hikes: data.hikes, error: '' });
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', hikes: [], error: error.message });
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__inner">
          <p className="eyebrow">Shared trail journal</p>
          <h1>Every hike, kept in one place.</h1>
          <p className="lede">
            Distance, climb, time on trail and how the day actually felt. Send the link to anyone — they can read
            every entry, and only the owner can add new ones.
          </p>
          <div className="hero__actions">
            {owner ? (
              <>
                <Link to="/hikes/new" className="btn btn--primary">
                  Log a hike
                </Link>
                <ShareButton label="Copy share link" />
              </>
            ) : (
              <ShareButton label="Copy share link" />
            )}
          </div>
        </div>
        <TrailGlyph seed="trail-journal-hero" className="hero__glyph" />
      </section>

      {owner === false ? <ReadOnlyNote ownerKnown /> : null}

      {state.status === 'ready' && state.hikes.length > 0 ? (
        <FeaturedHike hike={state.hikes[0]} owner={owner} />
      ) : null}

      {state.status === 'loading' ? <p className="muted">Loading hikes…</p> : null}
      {state.status === 'error' ? <p className="form-error">Could not load hikes: {state.error}</p> : null}

      {state.status === 'ready' ? (
        <>
          <StatsBar hikes={state.hikes} />
          {state.hikes.length === 0 ? (
            <div className="empty">
              <h2>No hikes yet</h2>
              <p>
                The journal is empty. {owner ? 'Log the first hike to start it off.' : 'The owner has not added a hike yet.'}
              </p>
              {owner ? (
                <Link to="/hikes/new" className="btn btn--primary">
                  Log a hike
                </Link>
              ) : null}
            </div>
          ) : (
            <>
              <div className="section-head">
                <h2>All hikes</h2>
                <span className="section-head__count">{state.hikes.length} entries</span>
              </div>
              <div className="hike-grid">
                {state.hikes.map((hike) => (
                  <HikeCard key={hike.id} hike={hike} />
                ))}
              </div>
            </>
          )}
        </>
      ) : null}
    </div>
  );
}
