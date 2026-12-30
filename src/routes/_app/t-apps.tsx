import { createFileRoute } from '@tanstack/react-router'
import { Apps } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-apps')({ component: AppsRoute })

/* not migrated yet: the screen still lives in src/legacy */
function AppsRoute() {
  return <Apps />
}
