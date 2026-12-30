import { createFileRoute } from '@tanstack/react-router'
import { Legal } from '@/legacy/customer'

export const Route = createFileRoute('/_app/terms')({ component: TermsRoute })

function TermsRoute() {
  return <Legal kind="terms" />
}
