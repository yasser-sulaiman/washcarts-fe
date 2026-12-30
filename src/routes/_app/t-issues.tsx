import { createFileRoute } from '@tanstack/react-router'
import { Issues } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-issues')({ component: IssuesRoute })

/* not migrated yet: the screen still lives in src/legacy */
function IssuesRoute() {
  return <Issues />
}
