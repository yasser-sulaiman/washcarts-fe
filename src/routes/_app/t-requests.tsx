import { createFileRoute } from '@tanstack/react-router'
import { RequestsPage } from '@/features/team/components/requests-page'

export const Route = createFileRoute('/_app/t-requests')({ component: RequestsPage })
