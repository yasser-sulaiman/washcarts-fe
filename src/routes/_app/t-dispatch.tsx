import { createFileRoute } from '@tanstack/react-router'
import { Dispatch } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-dispatch')({ component: DispatchRoute })

/* not migrated yet: the screen still lives in src/legacy */
function DispatchRoute() {
  return <Dispatch />
}
