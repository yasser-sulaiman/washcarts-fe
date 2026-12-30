import type { ButtonHTMLAttributes, ComponentType, ReactNode } from 'react'
import { AppLink } from '@/lib/router'

export interface BtnProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'className' | 'type' | 'children'
> {
  kind?: string
  /** prototype route key (e.g. "book", "wash-r1042"); renders a router link */
  to?: string
  icon?: ComponentType<{ size?: number | string; strokeWidth?: number }>
  className?: string
  children?: ReactNode
}

/* the prototype's button: pill button, or a link when `to` is given */
export function Btn({ kind = '', to, icon: I, children, className = '', ...rest }: BtnProps) {
  const cls = `btn ${kind} ${className}`
  const body = (
    <>
      {I && <I size={18} strokeWidth={2.2} />}
      {children}
    </>
  )
  if (to) {
    return (
      <AppLink to={to} className={cls} {...rest}>
        {body}
      </AppLink>
    )
  }
  return (
    <button type="button" className={cls} {...rest}>
      {body}
    </button>
  )
}
