import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link } from '../router.jsx';
import BroadcastForm from '../components/BroadcastForm.jsx';
import ShareButton from '../components/ShareButton.jsx';
import YouTubePanel from '../components/YouTubePanel.jsx';

function formatDate(value) {
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatBytes(bytes) {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function BroadcastsPage({ owner }) {
  const [state, setState] = useState({ status: 'loading', broadcasts: [], error: '' });

  useEffect(() => {
    let alive = true;
    api
      .listBroadcasts()
      .then((data) => {
        if (alive) setState({ status: 'ready', broadcasts: data.broadcasts, error: '' });
      })
      .catch((error) => {
        if (alive) setState({ status: 'error', broadcasts: [], error: error.message });
      });
    return () => {
      alive = false;
    };
  }, []);

  function handleCreated(broadcast) {
    setState((current) => ({ ...current, broadcasts: [broadcast, ...current.broadcasts] }));
  }

  async function handleDelete(id) {
    if (!window.confirm('Remove this broadcast?')) return;
    try {
      await api.deleteBroadcast(id);
      setState((current) => ({
        ...current,
        broadcasts: current.broadcasts.filter((broadcast) => broadcast.id !== id),
      }));
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }

  const count = state.status === 'ready' ? state.broadcasts.length : null;

  return (
    <div className="broadcasts">
      <section className="broadcasts-cover">
        <div className="broadcasts-wrap">
          <div className="broadcasts-cover__top">
            <p>Broadcasts</p>
            <p>{count === null ? '—' : `${count} ${count === 1 ? 'broadcast' : 'broadcasts'}`}</p>
          </div>

          <h1 className="display broadcasts-cover__title">
            <span>Listen in,</span>
            <em>from the trail.</em>
          </h1>

          <div className="broadcasts-cover__foot">
            <p className="plan-prose">
              Voice notes, recordings and video dispatches, posted as they happen. Anyone with the
              link can listen or watch; only the owner can post.
            </p>
            <ShareButton url={window.location.origin + '/broadcasts'} label="Copy broadcast link" />
          </div>
        </div>
      </section>

      {owner ? <YouTubePanel onPosted={handleCreated} /> : null}
      {owner ? <BroadcastForm onCreated={handleCreated} /> : null}

      <section className="plan-section">
        <div className="broadcasts-wrap">
          <p className="mono-label mono-label--brass">The archive — newest first</p>

          {state.status === 'loading' ? <p className="plan-notes__empty">Loading broadcasts…</p> : null}
          {state.status === 'error' ? (
            <p className="form-error">Could not load broadcasts: {state.error}</p>
          ) : null}

          {state.status === 'ready' && state.broadcasts.length === 0 ? (
            <div className="broadcasts-empty">
              <h2 className="display">No broadcasts yet.</h2>
              <p>
                {owner
                  ? 'Post the first recording above and it will appear here.'
                  : 'The owner has not posted a recording yet — check back after the next trip.'}
              </p>
              {owner ? null : (
                <Link to="/" className="btn btn--ghost">
                  Back to the journal
                </Link>
              )}
            </div>
          ) : null}

          {state.status === 'ready' && state.broadcasts.length > 0 ? (
            <ol className="broadcasts-list">
              {state.broadcasts.map((broadcast, index) => (
                <li key={broadcast.id} className="broadcast">
                  <span className="broadcast__no">{String(index + 1).padStart(2, '0')}</span>
                  <div className="broadcast__main">
                    <div className="broadcast__head">
                      <h2 className="broadcast__title">{broadcast.title}</h2>
                      <span className="broadcast__date">{formatDate(broadcast.date)}</span>
                    </div>
                    {broadcast.note ? <p className="broadcast__note">{broadcast.note}</p> : null}
                    {broadcast.video ? (
                      <div className="broadcast__embed">
                        <iframe
                          src={
                            broadcast.source === 'youtube'
                              ? `https://www.youtube.com/embed/${broadcast.video.id}`
                              : `https://www.loom.com/embed/${broadcast.video.id}`
                          }
                          title={broadcast.title}
                          frameBorder="0"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <audio
                        className="broadcast__player"
                        controls
                        preload="metadata"
                        src={broadcast.audioUrl}
                      />
                    )}
                    <div className="broadcast__meta">
                      {broadcast.audio ? (
                        <>
                          <span>{formatBytes(broadcast.audio.bytes)}</span>
                          <a className="broadcast__link" href={broadcast.audioUrl} download>
                            Download
                          </a>
                        </>
                      ) : (
                        <a
                          className="broadcast__link"
                          href={broadcast.video.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {broadcast.source === 'youtube' ? 'Watch on YouTube' : 'Watch on Loom'}
                        </a>
                      )}
                      {owner ? (
                        <button
                          type="button"
                          className="broadcast__link"
                          onClick={() => handleDelete(broadcast.id)}
                        >
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </section>
    </div>
  );
}
