import { createFileRoute } from '@tanstack/react-router'
import { QuoteRoute } from '@/legacy/customer'

export const Route = createFileRoute('/_app/quote/$id')({ component: QuoteDetailRoute })

function QuoteDetailRoute() {
  const { id } = Route.useParams()
  return <QuoteRoute key={id} id={id} />
}
