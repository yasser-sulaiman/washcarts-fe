import type { ReactNode } from 'react'
import { STATUS } from '@/features/booking/constants'

export function Badge({ tone = '', children }: { tone?: string; children: ReactNode }) {
  return <span className={'badge ' + tone}>{children}</span>
}

/* request status pill; `ops` shows the team-facing wording */
export function Status({ r, ops }: { r: { status: string }; ops?: boolean }) {
  const [a, tone, b] = STATUS[r.status] ?? ['', '', '']
  return <Badge tone={tone}>{ops ? b : a}</Badge>
}
