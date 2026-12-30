import { createFileRoute } from '@tanstack/react-router'
import { Offers } from '@/legacy/washer'

export const Route = createFileRoute('/_app/w-offers')({ component: OffersRoute })

/* not migrated yet: the screen still lives in src/legacy */
function OffersRoute() {
  return <Offers />
}
