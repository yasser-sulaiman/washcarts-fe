import { createFileRoute } from '@tanstack/react-router'
import { Messages } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-messages')({ component: MessagesRoute })

/* not migrated yet: the screen still lives in src/legacy */
function MessagesRoute() {
  return <Messages />
}
