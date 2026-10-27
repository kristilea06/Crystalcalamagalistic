import { formatDistance, formatDuration, formatElevation } from '../format.js';

export default function StatsBar({ hikes }) {
  if (hikes.length === 0) return null;

  const distance = hikes.reduce((sum, hike) => sum + Number(hike.distanceKm || 0), 0);
  const gain = hikes.reduce((sum, hike) => sum + Number(hike.elevationGainM || 0), 0);
  const minutes = hikes.reduce((sum, hike) => sum + Number(hike.durationMin || 0), 0);

  const stats = [
    { label: 'Hikes logged', value: String(hikes.length) },
    { label: 'Distance', value: formatDistance(Math.round(distance * 10) / 10) },
    { label: 'Elevation gained', value: formatElevation(gain) },
    { label: 'Time on trail', value: formatDuration(minutes) },
  ];

  return (
    <dl className="stats">
      {stats.map((stat) => (
        <div className="stats__item" key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
