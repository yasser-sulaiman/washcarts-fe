import { createFileRoute } from '@tanstack/react-router'
import { DesignPage } from '@/features/design/components/design-page'

export const Route = createFileRoute('/_app/design')({ component: DesignPage })
