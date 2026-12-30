import { createFileRoute } from '@tanstack/react-router'
import { Payouts } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-payouts')({ component: PayoutsRoute })

/* not migrated yet: the screen still lives in src/legacy */
function PayoutsRoute() {
  return <Payouts />
}
