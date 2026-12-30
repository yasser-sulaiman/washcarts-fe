import { createFileRoute } from '@tanstack/react-router'
import { Legal } from '@/legacy/customer'

export const Route = createFileRoute('/_app/privacy')({ component: PrivacyRoute })

function PrivacyRoute() {
  return <Legal kind="privacy" />
}
