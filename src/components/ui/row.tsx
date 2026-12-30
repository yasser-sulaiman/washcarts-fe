import { ChevronRight } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import { initials } from '@/lib/format'
import { AppLink } from '@/lib/router'

export interface RowProps {
  icon?: ComponentType<{ size?: number | string }>
  /** name shown in the round avatar (initials) */
  av?: string
  title?: ReactNode
  sub?: ReactNode
  right?: ReactNode
  /** prototype route key; renders a router link */
  to?: string
  onClick?: () => void
  chev?: boolean
}

/* list row: icon or avatar, title + sub, optional right side; a link, a button or a plain row */
export function Row({ icon: I, av, title, sub, right, to, onClick, chev }: RowProps) {
  const body = (
    <>
      {I && (
        <span className="ic">
          <I size={19} />
        </span>
      )}
      {av && <span className="av">{initials(av)}</span>}
      <span className="grow">
        <span className="h3" style={{ display: 'block' }}>
          {title}
        </span>
        {sub && (
          <span className="muted small" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {right}
      {(chev || to) && <ChevronRight size={18} className="muted" />}
    </>
  )
  if (to) {
    return (
      <AppLink to={to} className="item">
        {body}
      </AppLink>
    )
  }
  if (onClick) {
    return (
      <button type="button" className="item" onClick={onClick}>
        {body}
      </button>
    )
  }
  return <div className="item">{body}</div>
}
