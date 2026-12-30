import { createFileRoute } from '@tanstack/react-router'
import { JobsPage } from '@/features/washer/components/jobs-page'

export const Route = createFileRoute('/_app/w-jobs')({ component: JobsPage })
