import { createFileRoute } from '@tanstack/react-router'
import { TeamSignInPage } from '@/features/team/components/team-signin-page'

export const Route = createFileRoute('/_app/t-signin')({ component: TeamSignInPage })
