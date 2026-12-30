import { createFileRoute } from '@tanstack/react-router'
import { AppLayout } from '@/components/layout/app-layout'

/* Pathless layout: every screen except /book renders inside the Shell (components/layout/app-layout.tsx) */
export const Route = createFileRoute('/_app')({
  component: AppLayout,
})
