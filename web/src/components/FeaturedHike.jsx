import { Link } from '../router.jsx';
import RouteMap from './RouteMap.jsx';
import ItineraryList from './ItineraryList.jsx';
import { formatDate, formatDistance, formatDuration, formatElevation } from '../format.js';

export default function FeaturedHike({ hike, owner }) {
  if (!hike) return null;

  const paragraphs = (hike.description || '').split(/\n{2,}/).filter(Boolean);
  const hasRoute = Array.isArray(hike.route?.points) && hike.route.points.length > 1;

  return (
    <section className="intro">
      <div className="intro__grid">
        <div className="intro__text">
          <p className="mono-label mono-label--brass">Latest entry — {formatDate(hike.date)}</p>

          <h2 className="display intro__title">
            <Link to={`/hike/${hike.id}`}>{hike.title}</Link>
            {hike.location ? <em>{hike.location}</em> : null}
          </h2>

          <p className="intro__date">
            {hike.difficulty || 'Hike'} <span>·</span> {hasRoute ? 'GPS track attached' : 'No track yet'}
          </p>

          {paragraphs.length > 0 ? (
            <div className="intro__body">
              {paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
          ) : (
            <div className="intro__body">
              <p className="muted">No description on this entry yet.</p>
            </div>
          )}

          <dl className="intro__stats">
            <div className="intro__stat">
              <dt>Distance</dt>
              <dd>{formatDistance(hike.distanceKm)}</dd>
            </div>
            <div className="intro__stat">
              <dt>Ascent</dt>
              <dd>{formatElevation(hike.elevationGainM)}</dd>
            </div>
            <div className="intro__stat">
              <dt>Time on trail</dt>
              <dd>{formatDuration(hike.durationMin)}</dd>
            </div>
          </dl>

          <Link to={`/hike/${hike.id}`} className="arrow-link">
            Read the full entry <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="intro__visual">
          {hasRoute ? (
            <figure className="frame">
              <div className="frame__media">
                <RouteMap points={hike.route.points} label={`Route map for ${hike.title}`} />
                <div className="frame__braces" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              </div>
              <figcaption className="frame__caption">
                <span>GPS track · {hike.route.points.length} points</span>
                <span>{hike.route.distanceKm ? formatDistance(hike.route.distanceKm) : '—'}</span>
              </figcaption>
            </figure>
          ) : (
            <figure className="frame frame--empty">
              <div className="frame__media">
                <p>No GPS track on this entry yet.</p>
                {owner ? (
                  <Link to={`/hike/${hike.id}/edit`} className="btn btn--small">
                    Upload a GPX track
                  </Link>
                ) : null}
              </div>
              <figcaption className="frame__caption">
                <span>Track pending</span>
                <span>{formatDate(hike.date)}</span>
              </figcaption>
            </figure>
          )}

          <ItineraryList stops={hike.itinerary} heading="Itinerary — the day in order" />
        </div>
      </div>
    </section>
  );
}
