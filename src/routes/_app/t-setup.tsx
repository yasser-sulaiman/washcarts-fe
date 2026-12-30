import { createFileRoute } from '@tanstack/react-router'
import { Setup } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-setup')({ component: SetupRoute })

/* not migrated yet: the screen still lives in src/legacy */
function SetupRoute() {
  return <Setup />
}
