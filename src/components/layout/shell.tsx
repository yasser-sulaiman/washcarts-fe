import { Menu, RefreshCw, Settings, User, WifiOff } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Btn, Logo, P2Tag } from '@/components/ui'
import { BRAND } from '@/config/brand'
import { isLargeText, isOffline, isServerError } from '@/config/phases'
import { AppLink, go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { surfaceOf, useSessionStore } from '@/store/session.store'
import { useStore } from '@/store/use-store'
import { NAV, roleOf, teamNav, type NavItem } from './nav-config'
import { PrototypePanel } from './prototype-panel'

/* S-26.6 (Phase 2): one slim strip for every surface, drawn once here */
const NetBar = () => (
  <div id="netbar" className="netbar" role="status">
    <WifiOff size={15} aria-hidden="true" />
    <span>No connection. We’ll keep trying; what you typed is saved.</span>
    <P2Tag />
  </div>
)

/* S-26.7 (Phase 2): a calm full-page state for the page that failed; the page itself stays mounted underneath, so typed text is not lost */
const ERR_COPY: Record<string, [string, string]> = {
  customer: [
    'Something went wrong on our side',
    'Nothing was charged. What you typed is still here.',
  ],
  washer: [
    'Something went wrong on our side',
    'Your jobs and photos are safe. Nothing changed on your account.',
  ],
  team: [
    'The panel could not load this page',
    'This is on our side. No change was saved, and nothing was sent to customers or washers.',
  ],
}

function ServerError({ role, route }: { role: string; route: string }) {
  const { set } = useStore()
  const [ref] = useState(() => 'WC-' + Date.now().toString(36).slice(-6).toUpperCase())
  const [h, sub] = ERR_COPY[role] || ERR_COPY.customer
  const retry = () => set((p) => ({ flags: { ...(p.flags || {}), serverError: false } }))
  return (
    <div
      className="page stack narrow srverr"
      id="server-error"
      role="alert"
      style={cssVars({ '--g': '14px' })}
    >
      <span className="ic">
        <RefreshCw size={22} />
      </span>
      <div className="row wrap" style={cssVars({ '--g': '8px' })}>
        <h1 className="h1">{h}</h1>
        <P2Tag />
      </div>
      <p className="muted">{sub}</p>
      <div className="row wrap">
        <Btn onClick={retry}>Try again</Btn>
        {role !== 'team' && (
          <Btn kind="ghost" onClick={() => go('help')}>
            Contact the team
          </Btn>
        )}
      </div>
      <p className="muted small">
        {role === 'team'
          ? 'If it keeps happening, send this reference to the founder on call.'
          : 'If you contact us, mention this reference.'}
        <br />
        Reference{' '}
        <b className="num" id="err-ref">
          {ref}
        </b>{' '}
        · <span style={{ whiteSpace: 'nowrap' }}>page #{route}</span>
      </p>
    </div>
  )
}

type Renderable = ReactNode | ((tools: ReactNode) => ReactNode)

export interface ShellProps {
  route: string
  children: Renderable
  bare?: boolean
}

/* the app shell: top bar / side menu / bottom menu per surface and sign-in state, the Prototype menu, and the no-connection / server-error samples */
export function Shell({ route, children, bare }: ShellProps) {
  const { s } = useStore()
  const off = isOffline(s)
  const lt = isLargeText(s)
  const role = roleOf(route) || 'customer'
  /* the Help page is where "Contact the team" leads, so it stays readable */
  const err = isServerError(s) && route !== 'help'
  /* M-23.5: large text is one class on the root; S-26.6: full-height screens make room for the strip (useViewport measures it) */
  useEffect(() => {
    const el = document.documentElement
    el.classList.toggle('lt', lt)
    el.classList.toggle('offl', off)
    window.dispatchEvent(new Event('resize'))
  }, [lt, off])
  /* the page keeps its place in the tree (display: contents), so coming back from the error loses nothing */
  const page = (x: ReactNode, head?: ReactNode): ReactNode[] => [
    err && (
      <div
        key="err"
        className={head ? 'app' : undefined}
        style={head ? undefined : { display: 'contents' }}
      >
        {head}
        <main
          className={head ? 'main' : undefined}
          style={head ? undefined : { display: 'contents' }}
        >
          <ServerError role={role} route={route} />
        </main>
      </div>
    ),
    <div key="page" style={{ display: err ? 'none' : 'contents' }}>
      {x}
    </div>,
  ]
  return (
    <>
      {off && <NetBar />}
      <Frame route={route} bare={bare}>
        {bare
          ? (tools: ReactNode) =>
              page(
                (children as (tools: ReactNode) => ReactNode)(tools),
                <header className="topbar">
                  <div>
                    <AppLink to="home" className="logopill" aria-label={BRAND.name + ' home'}>
                      <Logo />
                    </AppLink>
                    <span className="grow" />
                    {tools}
                  </div>
                </header>,
              )
          : page(children as ReactNode)}
      </Frame>
    </>
  )
}

function Frame({ route, children, bare }: { route: string; children: Renderable; bare?: boolean }) {
  const { s, set } = useStore()
  /* the real session drives the customer navigation (shell is shared with the prototype screens) */
  const authed = useSessionStore((st) => !!st.accessToken)
  const sessionUser = useSessionStore((st) => st.user)
  useEffect(() => {
    const f = () => document.documentElement.toggleAttribute('data-scrolled', window.scrollY > 8)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [route])
  const role = roleOf(route) || 'customer'
  const items: NavItem[] =
    role === 'customer' && !authed ? NAV.guest : role === 'team' ? teamNav(s) : NAV[role]
  const applicantIn = !!(s.wapp && s.wapp.verified && s.wapp.session !== false)
  const on = (id: string) =>
    route === id ||
    (id === 'washes' && route.startsWith('wash-')) ||
    (id === 't-requests' && route.startsWith('t-req')) ||
    (id === 'w-jobs' && route.startsWith('w-job'))
  const count: Record<string, number> = {
    't-requests': s.requests.filter(
      (r: any) => ['matching', 'quote', 'out', 'payfail'].includes(r.status) || r.hold,
    ).length,
    't-messages': s.messages.filter((m: any) => m.open).length,
    't-apps': s.apps.filter((a: any) => a.status === 'New').length,
    't-issues': s.issues.filter((i: any) => i.status === 'Open').length,
    'w-offers': s.requests.filter((r: any) => r.status === 'matching').length,
  }
  /* the prototype menu is for the ROOT (team) surface only */
  const tools = surfaceOf(sessionUser) === 'team' ? <PrototypePanel /> : null
  if (bare) {
    const render = children as (tools: ReactNode) => ReactNode
    return (
      <>
        {render(tools)}
        <nav className="bottomnav chatnav" aria-label="Main">
          {items.map(([id, l, I, k]) => (
            <AppLink
              key={id}
              to={id}
              className={(id === 'book' ? 'on ' : '') + (k || '')}
              aria-current={id === 'book' ? 'page' : undefined}
            >
              <span>
                <I size={k ? 22 : 21} />
              </span>
              {l}
            </AppLink>
          ))}
        </nav>
      </>
    )
  }
  /* E-1.9: the team sign-in has no side menu: nothing of the panel shows before sign-in */
  if (route === 't-signin') {
    return (
      <div className="app signinonly">
        <header className="topbar">
          <div>
            <span className="grow" />
            {tools}
          </div>
        </header>
        <main className="main">{children as ReactNode}</main>
      </div>
    )
  }
  if (role === 'washer' && ['w-apply', 'w-apply-biz', 'w-status', 'w-setup'].includes(route)) {
    return (
      <div className={'app topnav onboard' + (applicantIn ? '' : ' guestnav')}>
        <header className="topbar">
          <div>
            <AppLink to="home" className="logopill" aria-label={BRAND.name + ' home'}>
              <Logo />
            </AppLink>
            <span className="grow" />
            {s.wapp && s.wapp.verified && s.wapp.session !== false ? (
              <>
                <span className="muted small only-w">{s.wapp.phone}</span>
                <button
                  type="button"
                  className="btn sm ghost tblink"
                  onClick={() => {
                    set((p) => ({ wapp: { ...p.wapp, session: false } }))
                    go('w-apply')
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <AppLink
                to="signin"
                className="btn sm ghost tblink"
                onClick={() => set({ signinRole: 'washer' })}
              >
                Sign in
              </AppLink>
            )}
            <span className="row protoslot" style={cssVars({ '--g': '8px' })}>
              {tools}
            </span>
          </div>
        </header>
        <main className="main">{children as ReactNode}</main>
        {!applicantIn && (
          <nav className="bottomnav" aria-label="Main">
            {NAV.guest.map(([id, l, I, k]) => (
              <AppLink
                key={id}
                to={id}
                className={(on(id) ? 'on ' : '') + (k || '')}
                aria-current={on(id) ? 'page' : undefined}
              >
                <span>
                  <I size={k ? 22 : 21} />
                </span>
                {l}
              </AppLink>
            ))}
          </nav>
        )}
      </div>
    )
  }
  if (role === 'customer') {
    const links: [string, string][] = [
      ['home', 'Home'],
      ...(authed ? [['washes', 'My washes'] as [string, string]] : []),
    ]
    return (
      <div className={'app topnav' + (route === 'home' ? ' athome' : '')}>
        <header className="topbar">
          <div>
            <AppLink to="home" className="logopill" aria-label={BRAND.name + ' home'}>
              <Logo />
            </AppLink>
            <nav className="navlinks" aria-label="Main">
              {links.map(([to, l]) => (
                <AppLink key={to} to={to} className={on(to) ? 'on' : ''}>
                  {l}
                </AppLink>
              ))}
            </nav>
            <span className="grow" />
            <AppLink
              to="app-settings"
              className={'btn sm ghost tblink only-web' + (on('app-settings') ? ' on' : '')}
            >
              <Settings size={16} />
              Settings
            </AppLink>
            <AppLink to={authed ? 'account' : 'signin'} className="btn sm ghost only-d tblink">
              {authed ? (
                <>
                  <User size={16} />
                  <span className="only-w">{(sessionUser?.name || 'Profile').split(' ')[0]}</span>
                </>
              ) : (
                'Sign in'
              )}
            </AppLink>
            <Btn kind="cta sm only-d" to="book">
              Book a wash
            </Btn>
            <span className="row protoslot" style={cssVars({ '--g': '8px' })}>
              {tools}
            </span>
          </div>
        </header>
        <main className="main">{children as ReactNode}</main>
        <nav className="bottomnav" aria-label="Main">
          {items.map(([id, l, I, k]) => (
            <AppLink
              key={id}
              to={id}
              className={(on(id) ? 'on ' : '') + (k || '')}
              aria-current={on(id) ? 'page' : undefined}
            >
              <span>
                <I size={k ? 22 : 21} />
              </span>
              {l}
            </AppLink>
          ))}
        </nav>
      </div>
    )
  }
  const phoneItems: NavItem[] = role === 'team' ? [...items, ['t-more', 'More', Menu]] : items
  return (
    <div className="app side">
      <nav className="sidenav" aria-label="Main">
        <AppLink to={items[0][0]}>
          <Logo />
        </AppLink>
        {items.map(([id, l, I, k]) => (
          <AppLink key={id} to={id} className={on(id) ? 'on' : ''} title={l}>
            <I size={20} />
            <span className="t">
              {l}
              {k === 'p2' && (
                <>
                  {' '}
                  <P2Tag />
                </>
              )}
            </span>
            {count[id] > 0 && <span className="dot">{count[id]}</span>}
          </AppLink>
        ))}
        <div className="foot">
          <span className="eyebrow t" style={{ padding: '0 12px' }}>
            {role === 'team' ? 'Team panel' : 'Washer'}
          </span>
        </div>
      </nav>
      <div className="main">
        <header className="topbar">
          <div>
            <span className="only-m">
              <Logo word={false} />
            </span>
            <b className="only-m">{role === 'team' ? 'Team' : 'Washer'}</b>
            <span className="grow" />
            {tools}
          </div>
        </header>
        {children as ReactNode}
      </div>
      <nav className="bottomnav" aria-label="Main">
        {phoneItems.map(([id, l, I]) => (
          <AppLink key={id} to={id} className={on(id) ? 'on' : ''}>
            <span>
              <I size={21} />
            </span>
            {l}
            {count[id] > 0 && <span className="dot">{count[id]}</span>}
          </AppLink>
        ))}
      </nav>
    </div>
  )
}
