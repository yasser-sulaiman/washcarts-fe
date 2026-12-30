import type { ReactNode } from 'react'

export function Field({
  label,
  hint,
  err,
  children,
}: {
  label?: ReactNode
  hint?: ReactNode
  err?: ReactNode
  children?: ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted xs">{hint}</small>}
      {err && <small className="err">{err}</small>}
    </label>
  )
}
