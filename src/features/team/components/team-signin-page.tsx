import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Logo } from '@/components/ui'
import { CodeLoginForm } from '@/features/auth/components/code-login-form'
import { signOut } from '@/features/auth/auth.api'
import type { UserRes } from '@/features/auth/auth.types'
import { A, go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { surfaceOf } from '@/store/session.store'

/* Team (root) panel sign-in: the same email/phone + code login, restricted to
 * a ROOT account. Other accounts are signed out again with a clear message. */
export function TeamSignInPage() {
  const [err, setErr] = useState('')

  const onLoggedIn = async (user: UserRes) => {
    if (surfaceOf(user) !== 'team') {
      await signOut()
      setErr('This number is not a team account. Use a ROOT team number.')
      return
    }
    go('t-requests')
  }

  return (
    <Page narrow>
      <div className="card stack tp-signin" id="t-signin" style={cssVars({ '--g': '14px' })}>
        <Logo />
        <div>
          <span className="eyebrow">Team panel</span>
          <h1 className="h1" style={{ marginTop: 4 }}>
            Sign in
          </h1>
        </div>
        <span className="muted">
          The panel opens only for team members. Use your team phone number or email: we email you a code.
        </span>
        {err && (
          <div className="banner bad" role="alert">
            <span>{err}</span>
          </div>
        )}
        <CodeLoginForm onLoggedIn={(user) => void onLoggedIn(user)} submitLabel="Open the panel" />
        <span className="muted small">
          Not on the team? <A to="home">Go to WashCarts</A> · Washers and customers sign in{' '}
          <A to="signin">here</A>.
        </span>
      </div>
    </Page>
  )
}
