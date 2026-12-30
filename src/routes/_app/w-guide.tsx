import { createFileRoute } from '@tanstack/react-router'
import { Guide } from '@/legacy/washer'

export const Route = createFileRoute('/_app/w-guide')({ component: GuideRoute })

/* not migrated yet: the screen still lives in src/legacy */
function GuideRoute() {
  return <Guide />
}
