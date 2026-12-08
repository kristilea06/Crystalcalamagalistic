import { Link } from '../router.jsx';
import { formatDate, formatDistance, formatDuration, formatElevation } from '../format.js';

export default function HikeCard({ hike, index }) {
  const number = String((index ?? 0) + 1).padStart(2, '0');

  return (
    <Link to={`/hike/${hike.id}`} className="entry">
      <span className="entry__num" aria-hidden="true">
        {number}
      </span>

      <div className="entry__body">
        <p className="entry__meta">
          {formatDate(hike.date)} · {hike.difficulty || 'Hike'}
        </p>
        <h3 className="entry__title">{hike.title}</h3>
        {hike.location ? <p className="entry__place">{hike.location}</p> : null}
        {hike.notes ? <p className="entry__excerpt">{hike.notes}</p> : null}
      </div>

      <dl className="entry__stats">
        <div className="entry__stat">
          <dt>Distance</dt>
          <dd>{formatDistance(hike.distanceKm)}</dd>
        </div>
        <div className="entry__stat">
          <dt>Ascent</dt>
          <dd>{formatElevation(hike.elevationGainM)}</dd>
        </div>
        <div className="entry__stat">
          <dt>Time</dt>
          <dd>{formatDuration(hike.durationMin)}</dd>
        </div>
      </dl>

      <span className="entry__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
