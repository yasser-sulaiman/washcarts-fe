import { createFileRoute } from '@tanstack/react-router'
import { TeamMetrics } from '@/legacy/team-pages'

export const Route = createFileRoute('/_app/t-metrics')({ component: TeamMetricsRoute })

/* not migrated yet: the screen still lives in src/legacy */
function TeamMetricsRoute() {
  return <TeamMetrics />
}
