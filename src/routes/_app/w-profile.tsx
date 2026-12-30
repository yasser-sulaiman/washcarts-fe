import { createFileRoute } from '@tanstack/react-router'
import { WasherProfilePage } from '@/features/washer/components/washer-profile-page'

export const Route = createFileRoute('/_app/w-profile')({ component: WasherProfilePage })
