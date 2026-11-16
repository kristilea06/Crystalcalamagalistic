import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Link, navigate } from '../router.jsx';
import ItineraryList from '../components/ItineraryList.jsx';
import RouteMap from '../components/RouteMap.jsx';
import ShareButton from '../components/ShareButton.jsx';
import TrailGlyph from '../components/TrailGlyph.jsx';
import { difficultySlug, formatDate, formatDistance, formatDuration, formatElevation } from '../format.js';

export default function HikeDetailPage({ hikeId, owner }) {
  const [state, setState] = useState({ status: 'loading', hike: null, error: '' });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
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
  }, [hikeId]);

  async function handleDelete() {
    if (!window.confirm('Delete this hike from the journal?')) return;
    setDeleting(true);
    try {
      await api.deleteHike(hikeId);
      navigate('/');
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
      setDeleting(false);
    }
  }

  if (state.status === 'loading') {
    return (
      <div className="page">
        <p className="muted">Loading hike…</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="page">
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

  const hike = state.hike;
  const paragraphs = (hike.notes || '').split(/\n{2,}/).filter(Boolean);
  const descriptionParagraphs = (hike.description || '').split(/\n{2,}/).filter(Boolean);
  const shareUrl = `${window.location.origin}/hike/${hike.id}`;

  return (
    <div className="page">
      <Link to="/" className="back-link">
        ← All hikes
      </Link>

      <article className="detail">
        <header className="detail__header">
          <div className="detail__meta-top">
            <span className="hike-card__date">{formatDate(hike.date)}</span>
            <span className={`chip chip--${difficultySlug(hike.difficulty)}`}>{hike.difficulty}</span>
          </div>
          <h1>{hike.title}</h1>
          {hike.location ? <p className="detail__location">{hike.location}</p> : null}
          <TrailGlyph seed={hike.id} className="detail__glyph" />
        </header>

        <dl className="detail__stats">
          <div>
            <dt>Distance</dt>
            <dd>{formatDistance(hike.distanceKm)}</dd>
          </div>
          <div>
            <dt>Elevation gain</dt>
            <dd>{formatElevation(hike.elevationGainM)}</dd>
          </div>
          <div>
            <dt>Time on trail</dt>
            <dd>{formatDuration(hike.durationMin)}</dd>
          </div>
          <div>
            <dt>Logged</dt>
            <dd>{formatDate(hike.createdAt.slice(0, 10))}</dd>
          </div>
        </dl>

        {Array.isArray(hike.route?.points) && hike.route.points.length > 1 ? (
          <div className="detail__map">
            <RouteMap points={hike.route.points} label={`Route map for ${hike.title}`} />
            <p className="route-meta">
              GPS track · {hike.route.points.length} points
              {hike.route.distanceKm ? ` · ${formatDistance(hike.route.distanceKm)}` : ''}
            </p>
          </div>
        ) : null}

        {descriptionParagraphs.length > 0 ? (
          <section className="detail__notes">
            <h2>About this hike</h2>
            {descriptionParagraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </section>
        ) : null}

        <ItineraryList stops={hike.itinerary} />

        {paragraphs.length > 0 ? (
          <section className="detail__notes">
            <h2>Field notes</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </section>
        ) : null}

        <section className="detail__actions">
          <div className="share">
            <h2>Share this hike</h2>
            <p>
              Anyone with the link can read this entry. Only the owner can edit or delete it.
            </p>
            <ShareButton url={shareUrl} label="Copy read-only link" variant="btn--primary" />
          </div>

          {owner ? (
            <div className="owner-actions">
              <h2>Owner tools</h2>
              <div className="owner-actions__row">
                <Link to={`/hike/${hike.id}/edit`} className="btn">
                  Edit hike
                </Link>
                <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={deleting}>
                  {deleting ? 'Deleting…' : 'Delete hike'}
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {state.error ? <p className="form-error">{state.error}</p> : null}
      </article>
    </div>
  );
}
