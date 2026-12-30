import { createFileRoute } from '@tanstack/react-router'
import { Earnings } from '@/legacy/washer'

export const Route = createFileRoute('/_app/w-earnings')({ component: EarningsRoute })

/* not migrated yet: the screen still lives in src/legacy */
function EarningsRoute() {
  return <Earnings />
}
