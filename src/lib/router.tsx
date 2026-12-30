import type { ComponentType, ReactNode } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'

/* Old prototype route keys (e.g. "wash-r1042", "t-home") map onto URLs:
 * "home" -> "/", "wash-<id>" -> "/wash/<id>", everything else -> "/<key>".
 * These helpers keep not-yet-migrated screens (`go`, `A`, `useRoute`) working
 * while every screen moves to TanStack Router file routes in src/routes/.
 * New code should use Link / useNavigate from @tanstack/react-router. */

const PARAM_ROUTE_PREFIXES = ['wash', 'quote', 'w-job', 't-req']

export function routeToPath(route: string): string {
  if (!route || route === 'home') return '/'
  for (const prefix of PARAM_ROUTE_PREFIXES) {
    if (route.startsWith(prefix + '-')) return `/${prefix}/${route.slice(prefix.length + 1)}`
  }
  return `/${route}`
}

export function pathToRoute(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/') return 'home'
  const parts = clean.slice(1).split('/')
  if (parts.length === 2 && PARAM_ROUTE_PREFIXES.includes(parts[0])) {
    return `${parts[0]}-${parts[1]}`
  }
  return parts.join('/')
}

interface RouterLike {
  navigate: (opts: { to: string }) => unknown
}

let routerRef: RouterLike | null = null

export function bindRouter(router: RouterLike): void {
  routerRef = router
  /* Temporary: legacy screens still render raw <a href="#route"> links; send them through the router. */
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null
    const a = target?.closest<HTMLAnchorElement>('a[href^="#"]')
    if (
      !a ||
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      a.target === '_blank'
    ) {
      return
    }
    const route = (a.getAttribute('href') || '').slice(1)
    if (!route) return
    e.preventDefault()
    go(route)
  })
}

/** Navigate by prototype route key (compat helper used by legacy code). */
export function go(route: string): void {
  const to = routeToPath(route)
  if (routerRef) routerRef.navigate({ to })
  else window.location.assign(to)
}

/** The current prototype route key, derived from the URL (compat hook). */
export function useRoute(): string {
  return useRouterState({ select: (st) => pathToRoute(st.location.pathname) })
}

/* TanStack Link is typed against the generated route tree; route keys stay
 * plain strings until the screens are migrated. */
const AnyLink = Link as unknown as ComponentType<Record<string, unknown>>

export interface AppLinkProps {
  to: string
  children?: ReactNode
  [key: string]: unknown
}

/** Link by prototype route key (keeps className / onClick / aria props). */
export function AppLink({ to, children, ...rest }: AppLinkProps) {
  return (
    <AnyLink to={routeToPath(to)} {...rest}>
      {children}
    </AnyLink>
  )
}

/** Prototype-compatible link: <A to="book">Book</A> */
export const A = AppLink
