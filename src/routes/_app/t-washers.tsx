import { createFileRoute } from '@tanstack/react-router'
import { WashersPage } from '@/features/team/components/washers-page'

export const Route = createFileRoute('/_app/t-washers')({ component: WashersPage })
