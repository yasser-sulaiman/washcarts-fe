import { AlertTriangle } from 'lucide-react'
import { Btn, Empty } from '@/components/ui'
import { Page } from '@/components/layout/page'
import { Shell } from '@/components/layout/shell'
import { useRoute } from '@/lib/router'

/* the NotFound content (Page + Empty); legacy screens render it inside their own page */
export function NotFound() {
  return (
    <Page narrow>
      <Empty
        icon={AlertTriangle}
        title="We can’t find that page"
        sub="It may have moved, or the link is wrong."
      >
        <Btn to="home">Go home</Btn>
      </Empty>
    </Page>
  )
}

/* the router's root notFoundComponent: the NotFound page inside the shell */
export function NotFoundPage() {
  const route = useRoute()
  return (
    <Shell route={route}>
      <NotFound />
    </Shell>
  )
}
