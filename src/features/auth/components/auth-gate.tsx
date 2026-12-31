import type { ComponentType, ReactNode } from 'react'
import { Navigate } from '@tanstack/react-router'
import { Page } from '@/components/layout/page'
import { Btn, Empty } from '@/components/ui'
import { Lock } from 'lucide-react'
import { routeToPath } from '@/lib/router'
import { surfaceOf, useSessionStore, type Surface } from '@/store/session.store'
import type { UserRes } from '../auth.types'

/* TanStack Navigate is typed against the generated route tree; redirect
 * targets here are prototype route keys converted with routeToPath. */
const AnyNavigate = Navigate as unknown as ComponentType<{ to: string; replace?: boolean }>

/* Renders the children only when the session exists (and, when `surface` is
 * given, belongs to that surface: customer, washer or team). With `redirectTo`,
 * a signed-in user of another surface is sent there instead of seeing the
 * "Wrong account type" state. */
export function AuthGate({
  surface,
  redirectTo,
  children,
}: {
  surface?: Surface | Surface[]
  /* Prototype route key (or a function of the user) to redirect to on a surface mismatch */
  redirectTo?: string | ((user: UserRes) => string)
  children: (user: UserRes) => ReactNode
}) {
  const accessToken = useSessionStore((st) => st.accessToken)
  const user = useSessionStore((st) => st.user)

  if (!accessToken || !user) {
    return (
      <Page narrow title="Sign in">
        <Empty
          icon={Lock}
          title="Sign in to continue"
          sub="Your account opens with a code we email you."
        >
          <Btn to="signin">Sign in</Btn>
          <Btn kind="line" to="signup">
            Create an account
          </Btn>
        </Empty>
      </Page>
    )
  }

  const allowed = surface ? (Array.isArray(surface) ? surface : [surface]) : null
  if (allowed && !allowed.includes(surfaceOf(user))) {
    const target = typeof redirectTo === 'function' ? redirectTo(user) : redirectTo
    if (target) return <AnyNavigate to={routeToPath(target)} replace />
    return (
      <Page narrow title="Wrong account">
        <Empty
          icon={Lock}
          title="This page is for a different account type"
          sub="Sign out and use the right phone number for this page."
        >
          <Btn to="signin">Open sign-in</Btn>
        </Empty>
      </Page>
    )
  }
  return <>{children(user)}</>
}
