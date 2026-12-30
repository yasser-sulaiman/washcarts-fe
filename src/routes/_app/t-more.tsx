import { createFileRoute } from '@tanstack/react-router'
import { TeamMore } from '@/components/layout/page'
import { MyAccount } from '@/legacy/team'

export const Route = createFileRoute('/_app/t-more')({ component: TMoreRoute })

function TMoreRoute() {
  return (
    <TeamMore>
      <MyAccount />
    </TeamMore>
  )
}
