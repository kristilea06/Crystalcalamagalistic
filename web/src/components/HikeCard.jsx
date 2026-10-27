import { Link } from '../router.jsx';
import { difficultySlug, formatDate, formatDistance, formatDuration, formatElevation } from '../format.js';
import TrailGlyph from './TrailGlyph.jsx';

export default function HikeCard({ hike }) {
  return (
    <Link to={`/hike/${hike.id}`} className="hike-card">
      <div className="hike-card__top">
        <span className="hike-card__date">{formatDate(hike.date)}</span>
        <span className={`chip chip--${difficultySlug(hike.difficulty)}`}>{hike.difficulty}</span>
      </div>

      <h3 className="hike-card__title">{hike.title}</h3>
      {hike.location ? <p className="hike-card__location">{hike.location}</p> : null}

      <dl className="hike-card__meta">
        <div>
          <dt>Distance</dt>
          <dd>{formatDistance(hike.distanceKm)}</dd>
        </div>
        <div>
          <dt>Gain</dt>
          <dd>{formatElevation(hike.elevationGainM)}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{formatDuration(hike.durationMin)}</dd>
        </div>
      </dl>

      {hike.notes ? <p className="hike-card__notes">{hike.notes}</p> : null}

      <TrailGlyph seed={hike.id} className="hike-card__glyph" />
    </Link>
  );
}
