import { createFileRoute } from '@tanstack/react-router'
import { DemoSeed } from './-components/demo-seed'

export const Route = createFileRoute('/_app/demo-approved')({ component: DemoApprovedRoute })

function DemoApprovedRoute() {
  return <DemoSeed kind="approved" />
}
