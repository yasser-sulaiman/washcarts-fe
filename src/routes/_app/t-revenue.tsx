import { createFileRoute } from '@tanstack/react-router'
import { TeamRevenue } from '@/legacy/team-pages'

export const Route = createFileRoute('/_app/t-revenue')({ component: TeamRevenueRoute })

/* not migrated yet: the screen still lives in src/legacy */
function TeamRevenueRoute() {
  return <TeamRevenue />
}
