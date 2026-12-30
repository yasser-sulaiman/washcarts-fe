import { Briefcase, Inbox, LayoutGrid, Palette, User } from 'lucide-react'
import { useState } from 'react'
import { Btn, P2Tag, Seg, Sheet, Switch } from '@/components/ui'
import { pilotOnly } from '@/config/phases'
import { AppLink } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { useStore } from '@/store/use-store'
import { SITEMAP, type NavIcon } from './nav-config'

const SURFACES: [string, string, NavIcon][] = [
  ['home', 'Customer', User],
  ['w-offers', 'Washer', Briefcase],
  ['t-home', 'Team', Inbox],
  ['design', 'Design', Palette],
]

/* Prototype menu: jump to any surface or screen, toggle the sample switches. Sample data only. */
export function PrototypePanel() {
  const [open, setOpen] = useState(false)
  const { s, set, reset, toast } = useStore()
  const flag = (k: string, v: unknown) => set((p) => ({ flags: { ...(p.flags || {}), [k]: v } }))

  /* M-2.7 sample: the saved card ran out; the first open wash raises an urgent issue for the team */
  const expireCard = (v: boolean) =>
    set((p) => {
      if (!v) return { me: { ...p.me, cardExp: undefined } }
      const r = p.requests.find(
        (x: any) => x.mine && !['paid', 'cancelled', 'quote', 'quoted'].includes(x.status),
      )
      return {
        me: { ...p.me, cardExp: '11/26' },
        issues:
          r && !p.issues.some((i: any) => /^Card expired/.test(i.kind) && i.status === 'Open')
            ? [
                {
                  id: 'i' + Date.now(),
                  kind: 'Card expired, wash in 24 h',
                  urgent: true,
                  req: r.id,
                  who: r.customer,
                  phone: r.phone,
                  note: `${p.me.card} expired 11/26. Ask the customer to update it at least 24 hours before the wash.`,
                  status: 'Open',
                  ago: 'Just now',
                  notes: [],
                },
                ...p.issues,
              ]
            : p.issues,
      }
    })

  return (
    <>
      <button
        className="btn icon protobtn"
        onClick={() => setOpen(true)}
        aria-label="Prototype menu"
        title="Prototype"
      >
        <LayoutGrid size={18} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Prototype">
        <p className="muted small">
          Sample data. Nothing is sent or charged. Pick a surface or jump to any screen.
        </p>
        <div className="grid" style={cssVars({ '--min': '140px', '--g': '8px' })}>
          {SURFACES.map(([to, l, I]) => (
            <AppLink key={to} to={to} className="card tap" onClick={() => setOpen(false)}>
              <I size={20} />
              <div className="h3" style={{ marginTop: 8 }}>
                {l}
              </div>
            </AppLink>
          ))}
        </div>
        {Object.entries(SITEMAP).map(([g, items]) => (
          <div key={g} className="stack" style={cssVars({ '--g': '2px' })}>
            <span className="eyebrow">{g}</span>
            <div className="list">
              {items
                .filter(([, l]) => !(pilotOnly(s) && /\((Phase 2|Later)\)$/.test(l)))
                .map(([to, l]) => (
                  <AppLink
                    key={to}
                    to={to}
                    className="item small"
                    style={{ padding: '9px 0' }}
                    onClick={() => setOpen(false)}
                  >
                    <span className="grow">{l}</span>
                  </AppLink>
                ))}
            </div>
          </div>
        ))}
        <label className="row between small">
          <span>
            <b style={{ display: 'block' }}>Decline the next charge</b>
            <span className="muted xs">Shows what happens when a card fails after a wash.</span>
          </span>
          <Switch
            on={!!s.declineNext}
            label="Decline the next charge"
            onChange={(v) => set({ declineNext: v })}
          />
        </label>
        <label className="row between small">
          <span>
            <b style={{ display: 'block' }}>Show add-on suggestions</b>
            <span className="muted xs">
              Washer suggests an add-on, customer adds a service. Only the customer can approve a
              price change.
            </span>
          </span>
          <Switch
            on={!(s.flags && s.flags.addons === false)}
            label="Show add-on suggestions"
            onChange={(v) => set((p) => ({ flags: { ...(p.flags || {}), addons: v } }))}
          />
        </label>
        <label className="row between small">
          <span>
            <b style={{ display: 'block' }}>Pilot only (Phase 1)</b>
            <span className="muted xs">
              Hides everything tagged Phase 2 or Later, so you see what ships in the pilot.
            </span>
          </span>
          <Switch
            on={!!(s.flags && s.flags.pilotOnly)}
            label="Pilot only"
            onChange={(v) => set((p) => ({ flags: { ...(p.flags || {}), pilotOnly: v } }))}
          />
        </label>
        {/* Phase 2 samples: each one switches a state that has no other way in. Hidden with "Pilot only" */}
        {!pilotOnly(s) && (
          <div className="stack" id="proto-p2" style={cssVars({ '--g': '12px' })}>
            <span className="row" style={cssVars({ '--g': '8px' })}>
              <span className="eyebrow">Phase 2 samples</span>
              <P2Tag />
            </span>
            <div className="stack" style={cssVars({ '--g': '6px' })}>
              <span className="small">
                <b style={{ display: 'block' }}>Team role</b>
                <span className="muted xs">
                  Who the team panel is viewed as. Support has no Setup; Read only cannot act.
                </span>
              </span>
              <Seg
                options={[
                  ['founder', 'Founder'],
                  ['team', 'Team'],
                  ['support', 'Support'],
                  ['readonly', 'Read only'],
                ]}
                value={(s.flags && s.flags.teamRole) || 'founder'}
                onChange={(v) => flag('teamRole', v)}
              />
            </div>
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Sample: the terms changed</b>
                <span className="muted xs">
                  A new terms version is published: the customer is asked to accept again.
                </span>
              </span>
              <Switch
                on={!!(s.flags && s.flags.termsChanged)}
                label="Sample: the terms changed"
                onChange={(v) => flag('termsChanged', v)}
              />
            </label>
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Sample: session expired</b>
                <span className="muted xs">
                  A signed-in customer is asked for a code again and returns to the same screen.
                </span>
              </span>
              <Switch
                on={!!(s.flags && s.flags.sessionExpired)}
                label="Sample: session expired"
                onChange={(v) => flag('sessionExpired', v)}
              />
            </label>
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Sample: my card has expired</b>
                <span className="muted xs">
                  The saved card ran out in 11/26 with a wash coming up; the team sees it as urgent.
                </span>
              </span>
              <Switch
                on={s.me.cardExp === '11/26'}
                label="Sample: my card has expired"
                onChange={expireCard}
              />
            </label>
            {/* S-26.6: one switch for the whole prototype; the washer's job keeps its photos on the phone with the same flag (W-11.10) */}
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Sample: no connection</b>
                <span className="muted xs">
                  The connection drops: a strip on every surface, and anything that needs the
                  network waits. The washer’s job keeps its photos on the phone.
                </span>
              </span>
              <Switch
                on={!!(s.flags && s.flags.offline)}
                label="Sample: no connection"
                onChange={(v) => flag('offline', v)}
              />
            </label>
            {/* S-26.7 */}
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Sample: server error</b>
                <span className="muted xs">
                  The page you are on fails to load on our side. “Try again” brings it back.
                </span>
              </span>
              <Switch
                on={!!(s.flags && s.flags.serverError)}
                label="Sample: server error"
                onChange={(v) => flag('serverError', v)}
              />
            </label>
            {/* M-23.5 */}
            <label className="row between small">
              <span>
                <b style={{ display: 'block' }}>Large text</b>
                <span className="muted xs">
                  Type is 30% larger on every surface, like the phone’s large-text setting. Lines
                  wrap; no button is cut off.
                </span>
              </span>
              <Switch
                on={!!(s.flags && s.flags.largeText)}
                label="Large text"
                onChange={(v) => flag('largeText', v)}
              />
            </label>
            <div>
              <button
                type="button"
                className="btn sm ghost"
                id="proto-cam"
                disabled={!s.camOk}
                onClick={() => {
                  set({ camOk: false })
                  toast('The camera explanation shows again')
                }}
              >
                Show camera explanation again
              </button>
            </div>
          </div>
        )}
        <Btn
          kind="line"
          onClick={() => {
            reset()
            setOpen(false)
            toast('Sample data reset')
          }}
        >
          Reset sample data
        </Btn>
      </Sheet>
    </>
  )
}
