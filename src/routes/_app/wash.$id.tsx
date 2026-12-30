import { createFileRoute } from '@tanstack/react-router'
import { WashDetailPage } from '@/features/booking/components/wash-detail-page'

export const Route = createFileRoute('/_app/wash/$id')({ component: WashDetailRoute })

function WashDetailRoute() {
  const { id } = Route.useParams()
  return <WashDetailPage key={id} id={Number(id)} />
}
