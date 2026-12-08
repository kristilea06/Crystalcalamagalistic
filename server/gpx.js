// Minimal, dependency-free GPX reader: turns a recorded track into the
// coordinate list the map draws, plus distance and ascent derived server-side.

const MAX_POINTS = 500;

function attribute(attributes, name) {
  const match = new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i').exec(attributes);
  return match ? match[1] : null;
}

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

export function parseGpx(text) {
  if (typeof text !== 'string' || !text.trim()) return { error: 'Attach a .gpx track file.' };

  // Normalise self-closing point elements so one pattern matches both forms.
  const normalized = text.replace(/<(trkpt|rtept|wpt)\b([^>]*?)\/>/gi, '<$1$2></$1>');
  const pointPattern = /<(trkpt|rtept|wpt)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi;

  const raw = [];
  let match;
  while ((match = pointPattern.exec(normalized)) !== null) {
    const lat = Number(attribute(match[2], 'lat'));
    const lon = Number(attribute(match[2], 'lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    const elevationMatch = /<ele>\s*(-?\d+(?:\.\d+)?)\s*<\/ele>/i.exec(match[3]);
    raw.push({ lat, lon, elevation: elevationMatch ? Number(elevationMatch[1]) : null });
  }

  if (raw.length < 2) {
    return { error: 'That file has no usable track points. Export the track from your device and try again.' };
  }

  let distanceKm = 0;
  let ascentM = 0;
  for (let index = 1; index < raw.length; index += 1) {
    const previous = raw[index - 1];
    const current = raw[index];
    distanceKm += haversineKm([previous.lat, previous.lon], [current.lat, current.lon]);
    if (previous.elevation !== null && current.elevation !== null && current.elevation > previous.elevation) {
      ascentM += current.elevation - previous.elevation;
    }
  }

  const stride = Math.ceil(raw.length / MAX_POINTS);
  const sampled = stride > 1 ? raw.filter((_, index) => index % stride === 0) : [...raw];
  const last = raw[raw.length - 1];
  const sampledLast = sampled[sampled.length - 1];
  if (sampledLast !== last && (sampledLast.lat !== last.lat || sampledLast.lon !== last.lon)) {
    sampled.push(last);
  }

  return {
    points: sampled.map((point) => [Number(point.lat.toFixed(6)), Number(point.lon.toFixed(6))]),
    distanceKm: Math.round(distanceKm * 10) / 10,
    ascentM: Math.round(ascentM),
    sourcePoints: raw.length,
  };
}
