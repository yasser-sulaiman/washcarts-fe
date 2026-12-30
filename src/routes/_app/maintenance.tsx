import { createFileRoute } from '@tanstack/react-router'
import { Maintenance } from '@/legacy/customer'

export const Route = createFileRoute('/_app/maintenance')({ component: MaintenanceRoute })

/* not migrated yet: the screen still lives in src/legacy */
function MaintenanceRoute() {
  return <Maintenance />
}
