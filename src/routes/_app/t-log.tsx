import { createFileRoute } from '@tanstack/react-router'
import { TeamLog } from '@/legacy/team-pages'

export const Route = createFileRoute('/_app/t-log')({ component: TeamLogRoute })

/* not migrated yet: the screen still lives in src/legacy */
function TeamLogRoute() {
  return <TeamLog />
}
