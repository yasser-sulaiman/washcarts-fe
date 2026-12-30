import { createFileRoute } from '@tanstack/react-router'
import { Shell } from '@/components/layout/shell'
import { BookPage } from '@/features/booking/components/book-page'

export const Route = createFileRoute('/book')({ component: BookRoute })

/* The booking form has its own top-level route with the Shell around it. */
function BookRoute() {
  return (
    <Shell route="book">
      <BookPage />
    </Shell>
  )
}
