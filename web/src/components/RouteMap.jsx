import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export default function RouteMap({ points, label = 'Route map' }) {
  const containerRef = useRef(null);
  const hasRoute = Array.isArray(points) && points.length > 1;

  useEffect(() => {
    if (!containerRef.current || !hasRoute) return undefined;

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
      attributionControl: true,
      zoomControl: true,
    });

    L.tileLayer(TILE_URL, { maxZoom: 17, attribution: TILE_ATTRIBUTION }).addTo(map);

    const latlngs = points.map(([lat, lon]) => [lat, lon]);
    L.polyline(latlngs, { color: '#2e3b2f', weight: 3, opacity: 0.95, lineJoin: 'round' }).addTo(map);

    const dot = { radius: 5, color: '#c5a880', weight: 2, fillColor: '#f8f5f0', fillOpacity: 1 };
    L.circleMarker(latlngs[0], dot).addTo(map).bindTooltip('Start', { direction: 'top' });
    L.circleMarker(latlngs[latlngs.length - 1], { ...dot, color: '#2e3b2f' })
      .addTo(map)
      .bindTooltip('Finish', { direction: 'top' });

    map.fitBounds(L.latLngBounds(latlngs), { padding: [28, 28] });

    return () => {
      map.remove();
    };
  }, [points, hasRoute]);

  if (!hasRoute) return null;

  return <div className="route-map" ref={containerRef} role="img" aria-label={label} />;
}
