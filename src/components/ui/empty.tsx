import type { ComponentType, ReactNode } from 'react'

export function Empty({
  icon: I,
  title,
  sub,
  children,
}: {
  icon?: ComponentType<{ size?: number | string }>
  title?: ReactNode
  sub?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="empty">
      {I && (
        <span className="ic">
          <I size={20} />
        </span>
      )}
      <b style={{ color: 'var(--ink)' }}>{title}</b>
      {sub && (
        <span className="small" style={{ maxWidth: 340 }}>
          {sub}
        </span>
      )}
      {children}
    </div>
  )
}
