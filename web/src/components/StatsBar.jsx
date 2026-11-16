import { formatDistance, formatDuration, formatElevation } from '../format.js';

export default function StatsBar({ hikes }) {
  if (hikes.length === 0) return null;

  const distance = hikes.reduce((sum, hike) => sum + Number(hike.distanceKm || 0), 0);
  const gain = hikes.reduce((sum, hike) => sum + Number(hike.elevationGainM || 0), 0);
  const minutes = hikes.reduce((sum, hike) => sum + Number(hike.durationMin || 0), 0);

  const stats = [
    { label: 'Entries filed', value: String(hikes.length) },
    { label: 'Distance walked', value: formatDistance(Math.round(distance * 10) / 10) },
    { label: 'Elevation gained', value: formatElevation(gain) },
    { label: 'Time on trail', value: formatDuration(minutes) },
  ];

  return (
    <section className="totals">
      <div className="totals__grid">
        <div className="totals__lead">
          <p className="mono-label mono-label--brass">Totals — the whole log</p>
          <h2 className="display totals__title">
            Figuring the <em>season so far.</em>
          </h2>
          <div className="rule" />
        </div>

        <dl className="totals__stats">
          {stats.map((stat) => (
            <div className="totals__stat" key={stat.label}>
              <dt>{stat.label}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
