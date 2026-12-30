import type { ReactNode } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Empty } from '@/components/ui'
import { Lock } from 'lucide-react'
import { surfaceOf, useSessionStore, type Surface } from '@/store/session.store'
import type { UserRes } from '../auth.types'

/* Renders the children only when the session exists (and, when `surface` is
 * given, belongs to that surface: customer, washer or team). */
export function AuthGate({
  surface,
  children,
}: {
  surface?: Surface | Surface[]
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
          sub="Your account opens with a code we text you."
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
