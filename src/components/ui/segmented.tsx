import type { ReactNode } from 'react'

type SegOption = string | [string, ReactNode]

export function Seg({
  options,
  value,
  onChange,
  block,
}: {
  options: SegOption[]
  value: string
  onChange: (v: string) => void
  block?: boolean
}) {
  return (
    <div className={'seg' + (block ? ' block' : '')} role="tablist">
      {options.map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o]
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={v === value}
            className={v === value ? 'on' : ''}
            onClick={() => onChange(v)}
          >
            {l}
          </button>
        )
      })}
    </div>
  )
}
