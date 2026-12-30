import type { ReactNode } from 'react'
import { cssVars } from '@/lib/style'

export function Section({
  title,
  action,
  children,
  sub,
}: {
  title?: ReactNode
  action?: ReactNode
  children?: ReactNode
  sub?: ReactNode
}) {
  return (
    <section className="stack" style={cssVars({ '--g': '12px' })}>
      <div className="row between">
        <div>
          <h2 className="h2">{title}</h2>
          {sub && <p className="muted small">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
