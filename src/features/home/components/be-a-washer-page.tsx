import { SiteFoot } from '@/components/layout/site-footer'
import { Btn } from '@/components/ui'
import { cssVars } from '@/lib/style'

/* public page for people who want to wash: its own address for search, no earnings figures (washers are independent, never "workers") */
export function BeAWasherPage() {
  return (
    <>
      <div className="page" style={cssVars({ '--w': '1352px', paddingBlock: '8px 56px' })}>
        <section className="workcard">
          <div className="stack" style={cssVars({ '--g': '16px' })}>
            <span className="eyebrow">For washers</span>
            <h1 className="d1 workh">
              <span className="muted">Be a</span> Washer!
            </h1>
            <p className="muted" style={{ maxWidth: '42ch', fontSize: '1.05rem' }}>
              Have a kit and a car? Pick up washes near you, on your own schedule, as an independent
              washer.
            </p>
            <div className="wstats">
              {[
                ['Your hours', 'go online when you want'],
                ['You choose', 'accept the jobs you want'],
                ['Independent', 'you run your own work'],
              ].map(([a, b]) => (
                <div key={a}>
                  <b>{a}</b>
                  <span>{b}</span>
                </div>
              ))}
            </div>
            <div className="row wrap" style={cssVars({ '--g': '10px' })}>
              <Btn kind="cta lg" disabled>
                Apply to be a washer
              </Btn>
              <Btn kind="line lg" to="w-guide">
                See how a job works
              </Btn>
            </div>
            <span className="muted small">
              Washer sign-up opens in phase 2. If you already have a washer account, sign in with
              your phone number.
            </span>
          </div>
          <div className="wphone-wrap">
            <div className="wphone">
              <div className="wphone-in">
                <span className="wnotch" />
                <span className="eyebrow">New offer</span>
                <b className="h3">Quick Exterior Wash</b>
                <span className="muted small">SUV in Palo Alto · 1.2 mi · Tomorrow 10–12</span>
                <span className="btn cta sm block" aria-hidden="true">
                  Accept
                </span>
                <span className="btn line sm block" aria-hidden="true">
                  Decline
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
      <div
        className="page stack"
        style={cssVars({ '--w': '860px', '--g': '18px', paddingBlock: '8px 56px' })}
      >
        <h2 className="h1 center">How it works for washers</h2>
        <div className="grid" style={cssVars({ '--min': '220px', '--g': '20px' })}>
          {[
            [
              'Apply in a few minutes',
              'Tell us where you wash and what kit you have. A background check follows a conditional approval.',
            ],
            [
              'Choose your jobs',
              'Go online when you want. Accept the offers that suit you; passing an offer never counts against you.',
            ],
            [
              'Wash and get paid',
              'Follow the steps in the app, add before and after photos, and see each job in your earnings.',
            ],
          ].map(([a, b]) => (
            <div key={a} className="card stack" style={cssVars({ '--g': '8px' })}>
              <b className="h3">{a}</b>
              <span className="muted small">{b}</span>
            </div>
          ))}
        </div>
        <div className="center stack" style={cssVars({ '--g': '8px', alignItems: 'center' })}>
          <Btn kind="cta lg" disabled>
            Apply to be a washer
          </Btn>
          <span className="muted small">Sign-up opens in phase 2.</span>
        </div>
      </div>
      <SiteFoot />
    </>
  )
}
