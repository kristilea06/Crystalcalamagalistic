export function formatDate(iso) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDistance(km) {
  const value = Number(km);
  return `${value % 1 === 0 ? value : value.toFixed(1)} km`;
}

export function formatElevation(metres) {
  return `${Math.round(Number(metres)).toLocaleString('en-US')} m`;
}

export function formatDuration(minutes) {
  const total = Math.round(Number(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return hours > 0 ? `${hours}h ${String(rest).padStart(2, '0')}m` : `${rest}m`;
}

export function difficultySlug(difficulty) {
  return String(difficulty || '').toLowerCase();
}
