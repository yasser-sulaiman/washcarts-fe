import { createFileRoute } from '@tanstack/react-router'
import { Waitlist } from '@/legacy/customer'

export const Route = createFileRoute('/_app/waitlist')({ component: WaitlistRoute })

/* not migrated yet: the screen still lives in src/legacy */
function WaitlistRoute() {
  return <Waitlist />
}
