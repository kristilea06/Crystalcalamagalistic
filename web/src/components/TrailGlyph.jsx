export default function TrailGlyph({ seed = 'trail', className = '' }) {
  let hash = 0;
  for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) % 100000;

  const steps = 9;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    hash = (hash * 1103515245 + 12345) % 2147483648;
    const x = (i / steps) * 100;
    const y = 27 - ((hash % 1000) / 1000) * 21;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return (
    <svg
      className={`trail-glyph ${className}`.trim()}
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <polyline points={points.join(' ')} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
