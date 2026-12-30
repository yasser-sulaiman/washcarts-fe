import { Outlet } from '@tanstack/react-router'
import { SessionGate } from '@/legacy/customer'
import { useViewport } from '@/lib/hooks/use-viewport'
import { useRoute } from '@/lib/router'
import { Shell } from './shell'

/* Layout of the `_app` routes: the Shell for every screen except /book (that
 * route brings its own Shell). S-26.8: one session check for every customer
 * page; the washer, team and design pages have their own sign-in. */
export function AppLayout() {
  const route = useRoute()
  useViewport()
  const cust =
    !/^(w-|t-)/.test(route) && !['design', 'demo-review', 'demo-approved', 'signin'].includes(route)
  return (
    <>
      {cust ? <SessionGate /> : null}
      <Shell route={route}>
        <Outlet />
      </Shell>
    </>
  )
}
