import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link } from '../router.jsx';
import FeaturedHike from '../components/FeaturedHike.jsx';
import HikeCard from '../components/HikeCard.jsx';
import StatsBar from '../components/StatsBar.jsx';
import ShareButton from '../components/ShareButton.jsx';
import BroadcastBand from '../components/BroadcastBand.jsx';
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

  const count = state.status === 'ready' ? state.hikes.length : null;

  return (
    <div className="journal">
      <section className="cover">
        <div className="cover__terrain" aria-hidden="true">
          <TrailGlyph seed="cover-a" />
          <TrailGlyph seed="cover-b" />
          <TrailGlyph seed="cover-c" />
        </div>

        <div className="cover__top">
          <div>
            <p>Trail journal</p>
            <p>Owner&rsquo;s log</p>
          </div>
          <div className="cover__top-right">
            <p>Read-only for visitors</p>
            <p>{count === null ? '—' : `${count} ${count === 1 ? 'entry' : 'entries'} filed`}</p>
          </div>
        </div>

        <div className="cover__body">
          <h1 className="display cover__title">
            <span>Every hike,</span>
            <em>kept in one place.</em>
          </h1>
          <div className="cover__tagline">
            <div className="rule" />
            <p>Distance · climb · time on trail · the map and the stops</p>
          </div>
        </div>

        <div className="cover__foot">
          <div className="cover__foot-main">
            <p className="cover__line">A record of the days outside — open to anyone, written by one.</p>
            <div className="cover__actions">
              {owner ? (
                <Link to="/hikes/new" className="btn btn--primary">
                  Log a hike
                </Link>
              ) : null}
              <ShareButton label="Copy share link" />
            </div>
          </div>
          <div className="cover__coords">
            <span>Shared link</span>
            <span>Owner-only entries</span>
          </div>
        </div>
      </section>

      {owner === false ? <ReadOnlyNote ownerKnown /> : null}

      <BroadcastBand />

      {state.status === 'ready' && state.hikes.length > 0 ? (
        <FeaturedHike hike={state.hikes[0]} owner={owner} />
      ) : null}

      {state.status === 'loading' ? (
        <div className="log">
          <p className="mono-label">Loading hikes…</p>
        </div>
      ) : null}
      {state.status === 'error' ? (
        <div className="log">
          <p className="form-error">Could not load hikes: {state.error}</p>
        </div>
      ) : null}

      {state.status === 'ready' ? (
        <>
          <section className="log">
            <div className="log__inner">
              <div className="log__head">
                <div>
                  <p className="mono-label mono-label--brass">The log — every entry</p>
                  <h2 className="display log__title">
                    Days on <em>the trail.</em>
                  </h2>
                </div>
                <span className="log__count">
                  {count} {count === 1 ? 'entry' : 'entries'}
                </span>
              </div>

              {state.hikes.length === 0 ? (
                <div className="empty">
                  <h2>No hikes yet</h2>
                  <p>
                    The journal is empty.{' '}
                    {owner ? 'Log the first hike to start it off.' : 'The owner has not added a hike yet.'}
                  </p>
                  {owner ? (
                    <Link to="/hikes/new" className="btn btn--primary">
                      Log a hike
                    </Link>
                  ) : null}
                </div>
              ) : (
                state.hikes.map((hike, index) => <HikeCard key={hike.id} hike={hike} index={index} />)
              )}
            </div>
          </section>

          <StatsBar hikes={state.hikes} />
        </>
      ) : null}
    </div>
  );
}
