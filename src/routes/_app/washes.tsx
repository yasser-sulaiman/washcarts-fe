import { createFileRoute } from '@tanstack/react-router'
import { WashesPage } from '@/features/booking/components/washes-page'

export const Route = createFileRoute('/_app/washes')({ component: WashesPage })
