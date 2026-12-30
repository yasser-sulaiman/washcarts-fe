import { createFileRoute } from '@tanstack/react-router'
import { UpdateRequired } from '@/legacy/customer'

export const Route = createFileRoute('/_app/update-required')({ component: UpdateRequiredRoute })

/* not migrated yet: the screen still lives in src/legacy */
function UpdateRequiredRoute() {
  return <UpdateRequired />
}
