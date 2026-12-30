import { Check } from 'lucide-react'
import { cssVars } from '@/lib/style'

export function Chips({
  options,
  value,
  onChange,
  multi,
}: {
  options: string[]
  value: any
  onChange: (v: any) => void
  multi?: boolean
}) {
  return (
    <div className="row wrap" style={cssVars({ '--g': '8px' })}>
      {options.map((o) => {
        const on = multi ? value.includes(o) : value === o
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            className={'chip' + (on ? ' on' : '')}
            onClick={() =>
              onChange(multi ? (on ? value.filter((x: string) => x !== o) : [...value, o]) : o)
            }
          >
            {on && multi && <Check size={15} />}
            {o}
          </button>
        )
      })}
    </div>
  )
}
