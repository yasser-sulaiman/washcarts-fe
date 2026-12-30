/* the brand stripe: mint, aqua, blue and pink waves */
export function Stripe({ h = 120 }: { h?: number }) {
  return (
    <svg
      className="stripe"
      viewBox="0 0 800 160"
      preserveAspectRatio="none"
      style={{ height: h }}
      aria-hidden="true"
    >
      {['var(--mint)', 'var(--aqua)', 'var(--blue)', 'var(--pink)'].map((c, i) => (
        <path
          key={i}
          d={`M-20 ${118 + i * 16} C 240 ${118 + i * 16}, 520 ${30 + i * 16}, 820 ${30 + i * 16}`}
          fill="none"
          stroke={c}
          strokeWidth="16.5"
        />
      ))}
    </svg>
  )
}
