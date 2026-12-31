import { Check } from 'lucide-react'
import { Page } from '@/components/layout/page'
import { Btn } from '@/components/ui'
import { A, go } from '@/lib/router'
import { homeRouteOf, surfaceOf, useSessionStore } from '@/store/session.store'
import { signOut } from '../auth.api'
import { CodeLoginForm } from './code-login-form'

/* Code sign-in (email or mobile number) wired to the backend. Washer sign-up is disabled in phase 1:
 * there is no washer role switch and no application path from here. */
export function SignInPage() {
  const user = useSessionStore((st) => st.user)
  const accessToken = useSessionStore((st) => st.accessToken)

  const onLoggedIn = () => {
    const current = useSessionStore.getState().user
    go(homeRouteOf(current))
  }

  return (
    <div className="auth">
      <div className="authbar" aria-hidden="true">
        <i style={{ width: '100%' }} />
      </div>
      <Page
        narrow
        title={
          <>
            <span className="muted">Welcome back.</span> Sign in with your email or mobile number.
          </>
        }
        sub="No password. Your profile opens with a code we email you."
        back="home"
      >
        {accessToken && user ? (
          <div className="card stack" style={{ gap: 10 }}>
            <b>You are signed in as {user.name}</b>
            <span className="muted small">
              {surfaceOf(user) === 'team'
                ? 'Team panel account'
                : surfaceOf(user) === 'washer'
                  ? 'Washer account'
                  : 'Customer account'}
            </span>
            <div className="row wrap" style={{ gap: 8 }}>
              <Btn onClick={() => go(homeRouteOf(user))}>Continue</Btn>
              <Btn kind="line" onClick={() => void signOut()}>
                Sign out
              </Btn>
            </div>
          </div>
        ) : (
          <CodeLoginForm onLoggedIn={onLoggedIn} />
        )}
        <p className="small muted">
          New to WashCarts?{' '}
          <A to="signup" className="lnk">
            Create your account
          </A>{' '}
          and book your first wash.
        </p>
        <p className="small muted">
          Team member?{' '}
          <A to="t-signin" className="lnk">
            Open the team sign-in
          </A>
          .
        </p>
      </Page>
      <aside className="authside">
        <h2>
          Book a wash.
          <br />
          <span className="ul">Get your</span> day back.
        </h2>
        <ul>
          <li>
            <Check size={18} />
            See your price before you book
          </li>
          <li>
            <Check size={18} />
            Pay after the wash
          </li>
          <li>
            <Check size={18} />
            Before and after photos on your phone
          </li>
        </ul>
      </aside>
    </div>
  )
}
