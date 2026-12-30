import { cssVars } from '@/lib/style'

/* step bar in the brand stripe: finished steps take mint, aqua, blue and pink from left to right, the current one pulses, the rest stay grey */
const BAND = ['var(--mint)', 'var(--aqua)', 'var(--blue)', 'var(--pink)']

export interface BrandStepsProps {
  total: number
  at: number
  done?: boolean
  className?: string
  label?: string
  onPick?: (i: number) => void
}

export function BrandSteps({ total, at, done, className = '', label, onPick }: BrandStepsProps) {
  return (
    <div
      className={'bsteps ' + className + (onPick ? ' picks' : '')}
      role={onPick ? 'group' : 'progressbar'}
      aria-label={label || `Step ${Math.min(at + 1, total)} of ${total}`}
      aria-valuemin={onPick ? undefined : 0}
      aria-valuemax={onPick ? undefined : total}
      aria-valuenow={onPick ? undefined : done ? total : at}
    >
      {Array.from({ length: total }).map((_, i) => {
        const seg = (
          <i
            key={i}
            className={done || i < at ? 'on' : i === at ? 'now' : ''}
            style={cssVars({ '--c': BAND[Math.min(3, Math.floor((i * 4) / total))] })}
          />
        )
        return onPick ? (
          <button
            key={i}
            type="button"
            className="bhit"
            disabled={done || i >= at}
            aria-label={`Go back to question ${i + 1}`}
            onClick={() => onPick(i)}
          >
            {seg}
          </button>
        ) : (
          seg
        )
      })}
    </div>
  )
}
