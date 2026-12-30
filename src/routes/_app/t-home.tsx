import { createFileRoute } from '@tanstack/react-router'
import { Today } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-home')({ component: TodayRoute })

/* not migrated yet: the screen still lives in src/legacy */
function TodayRoute() {
  return <Today />
}
