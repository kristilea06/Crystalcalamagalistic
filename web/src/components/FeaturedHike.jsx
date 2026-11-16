import { Link } from '../router.jsx';
import RouteMap from './RouteMap.jsx';
import ItineraryList from './ItineraryList.jsx';
import { difficultySlug, formatDate, formatDistance, formatDuration, formatElevation } from '../format.js';

export default function FeaturedHike({ hike, owner }) {
  if (!hike) return null;

  const paragraphs = (hike.description || '').split(/\n{2,}/).filter(Boolean);
  const hasRoute = Array.isArray(hike.route?.points) && hike.route.points.length > 1;

  return (
    <section className="featured">
      <div className="section-head">
        <h2>Latest hike</h2>
        <Link to={`/hike/${hike.id}`} className="section-head__link">
          Read the full entry →
        </Link>
      </div>

      <div className="featured__card">
        <div className="featured__body">
          <div className="featured__meta">
            <span className="featured__date">{formatDate(hike.date)}</span>
            <span className={`chip chip--${difficultySlug(hike.difficulty)}`}>{hike.difficulty}</span>
          </div>

          <h3 className="featured__title">
            <Link to={`/hike/${hike.id}`}>{hike.title}</Link>
          </h3>
          {hike.location ? <p className="featured__location">{hike.location}</p> : null}

          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph) => (
              <p className="featured__text" key={paragraph.slice(0, 24)}>
                {paragraph}
              </p>
            ))
          ) : (
            <p className="featured__text muted">No description on this entry yet.</p>
          )}

          <dl className="featured__stats">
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
          </dl>
        </div>

        <div className="featured__map">
          {hasRoute ? (
            <>
              <RouteMap points={hike.route.points} label={`Route map for ${hike.title}`} />
              <p className="route-meta">
                GPS track · {hike.route.points.length} points
                {hike.route.distanceKm ? ` · ${formatDistance(hike.route.distanceKm)}` : ''}
              </p>
            </>
          ) : (
            <div className="route-map route-map--empty">
              <p>No GPS track on this entry yet.</p>
              {owner ? (
                <Link to={`/hike/${hike.id}/edit`} className="btn btn--ghost btn--small">
                  Upload a GPX track
                </Link>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <ItineraryList stops={hike.itinerary} />
    </section>
  );
}
