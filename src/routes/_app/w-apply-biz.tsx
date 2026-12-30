import { createFileRoute } from '@tanstack/react-router'
import { WasherSignupClosedPage } from '@/features/washer/components/washer-signup-closed-page'

/* Washer sign-up is disabled in phase 1 (washers are added to the database). */
export const Route = createFileRoute('/_app/w-apply-biz')({ component: WasherSignupClosedPage })
