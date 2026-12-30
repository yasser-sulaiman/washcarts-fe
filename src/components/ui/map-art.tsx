export type MapPin = [x: number, y: number, color?: string]

/* sample map illustration with an optional route and pins */
export function MapArt({ route, pins = [] }: { route?: boolean; pins?: MapPin[] }) {
  return (
    <div className="map">
      <svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="400" height="225" fill="var(--surface-2)" />
        <path d="M-10 150Q130 110 410 160V190Q130 140-10 180z" fill="var(--sky-soft)" />
        <g stroke="var(--bg)" strokeWidth="10" strokeLinecap="round" fill="none">
          <path d="M-10 60H410M-10 205H410M70-10V240M210-10V240M330-10V240" />
          <path d="M-10 10 410 120" strokeWidth="7" />
        </g>
        {route && (
          <path
            d="M92 168 C 140 150, 170 120, 212 96"
            fill="none"
            stroke="var(--blue)"
            strokeWidth="4"
            strokeDasharray="2 9"
            strokeLinecap="round"
          />
        )}
        {route && (
          <circle cx="92" cy="168" r="9" fill="var(--blue)" stroke="var(--bg)" strokeWidth="3" />
        )}
        {pins.map(([x, y, c], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="8"
            fill={c || 'var(--ink)'}
            stroke="var(--bg)"
            strokeWidth="3"
          />
        ))}
        <g transform="translate(212 96)">
          <circle r="14" fill="var(--ink)" />
          <circle r="5" fill="var(--mint)" />
        </g>
      </svg>
    </div>
  )
}
