import { Outlet, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { NotFoundPage } from '@/components/pages/not-found-page'
import { AppToast } from '@/components/ui/toast'
import { useMockCharging } from '@/store/use-mock-charging'

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFoundPage,
})

function RootComponent() {
  useMockCharging()
  return (
    <ErrorBoundary>
      <Outlet />
      <AppToast />
      {import.meta.env.DEV && <TanStackRouterDevtools position="bottom-right" />}
    </ErrorBoundary>
  )
}
