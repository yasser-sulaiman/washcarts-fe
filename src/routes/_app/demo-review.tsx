import { createFileRoute } from '@tanstack/react-router'
import { DemoSeed } from './-components/demo-seed'

export const Route = createFileRoute('/_app/demo-review')({ component: DemoReviewRoute })

function DemoReviewRoute() {
  return <DemoSeed kind="review" />
}
