import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { P2Tag, Row } from '@/components/ui'
import { AppLink } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { useStore } from '@/store/use-store'
import { teamNav } from './nav-config'

/* standard page frame: title, subtitle, optional back link and actions */
export function Page({
  title,
  sub,
  back,
  actions,
  children,
  w,
  narrow,
}: {
  title?: ReactNode
  sub?: ReactNode
  /** prototype route key the back button goes to */
  back?: string
  actions?: ReactNode
  children?: ReactNode
  w?: string
  narrow?: boolean
}) {
  return (
    <div
      className={'page stack' + (narrow ? ' narrow' : '')}
      style={cssVars({ '--g': '22px', ...(w ? { '--w': w } : {}) })}
    >
      {(title || back) && (
        <div className="row between wrap top">
          <div className="row top" style={cssVars({ '--g': '8px' })}>
            {back && (
              <AppLink to={back} className="btn icon" aria-label="Back" style={{ marginLeft: -10 }}>
                <ArrowLeft size={20} />
              </AppLink>
            )}
            <div>
              <h1 className="h1">{title}</h1>
              {sub && (
                <p className="muted" style={{ marginTop: 4, maxWidth: '60ch' }}>
                  {sub}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="row wrap">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

/* the phone's "More" page: the rest of the team menu, then the signed-in person's own account (E-1.10) */
export function TeamMore({ children }: { children?: ReactNode }) {
  const { s } = useStore()
  return (
    <Page title="More">
      <div className="list">
        {teamNav(s)
          .slice(4)
          .map(([id, l, I, k]) => (
            <Row key={id} icon={I} title={l} to={id} right={k === 'p2' ? <P2Tag /> : undefined} />
          ))}
      </div>
      {children}
    </Page>
  )
}
