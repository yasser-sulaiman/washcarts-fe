import { createFileRoute } from '@tanstack/react-router'
import { JobPage } from '@/features/washer/components/job-page'

export const Route = createFileRoute('/_app/w-job/$id')({ component: JobRoute })

function JobRoute() {
  const { id } = Route.useParams()
  return <JobPage key={id} id={Number(id)} />
}
