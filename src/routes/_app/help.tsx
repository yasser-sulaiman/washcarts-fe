import { createFileRoute } from '@tanstack/react-router'
import { Help } from '@/legacy/customer'

export const Route = createFileRoute('/_app/help')({ component: HelpRoute })

/* not migrated yet: the screen still lives in src/legacy */
function HelpRoute() {
  return <Help />
}
