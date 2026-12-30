import { ArrowRight, Check, Star } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { SiteFoot } from '@/components/layout/site-footer'
import { Badge, Btn, P2Tag, Section } from '@/components/ui'
import { BRAND } from '@/config/brand'
import { pilotOnly } from '@/config/phases'
import { SERVICES, type ServiceKey } from '@/config/services'
import { PayDue } from '@/features/booking/components/pay-due'
import { Faq } from '@/features/help/faq'
import { REVIEWS } from '@/features/reviews/constants'
import { useT } from '@/i18n/use-t'
import { priceTag } from '@/lib/money'
import { A } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { useStore } from '@/store/use-store'
import { useSessionStore } from '@/store/session.store'

const CARDS: [ServiceKey, string, string[], string][] = [
  ['exterior', 'Quick exterior wash', ['Local washer', 'No water'], 'Request exterior'],
  [
    'mobile',
    'Mobile detailing, inside and out',
    ['Mobile detailer', 'At your place'],
    'Request inside & out',
  ],
  ['shop', 'Full detail at a partner shop', ['Detail shop', 'We book it'], 'Request detailing'],
]

const QUOTES: [string, string][] = [
  [
    'Hans',
    '“Saving time and getting my car washed wherever I want for $40 is perfect! If there were a monthly subscription, I’d sign up.”',
  ],
  [
    'Jonathan',
    '“My car looked brand new in 2 hours, for $200! I don’t get why I was paying $500–600 and waiting 6 hours until now. WashCarts found me the right service, fast.”',
  ],
  [
    'Sarah, mom of three',
    '“I kept putting off getting the car cleaned before our third baby arrived. On our way to the hospital we entered our details on WashCarts, and the car was fully detailed within 2 hours! Unbelievable.”',
  ],
]

/* E-28.5 (later): reviews the customer allowed and the team switched on in the panel (s.reviewsShown) */
function ShownReviews() {
  const { s } = useStore()
  const ids: string[] = s.reviewsShown || ['rv2']
  const list = REVIEWS.filter((v) => v.ok && ids.includes(v.id))
  if (pilotOnly(s) || !list.length) return null
  return (
    <div
      className="page stack"
      id="home-reviews"
      style={cssVars({ '--w': '1352px', '--g': '16px', paddingBottom: '56px' })}
    >
      <div className="center">
        <span className="row" style={cssVars({ '--g': '8px', justifyContent: 'center' })}>
          <b>From our customers</b>
          <P2Tag later />
        </span>
      </div>
      <div className="grid" style={cssVars({ '--min': '280px' })}>
        {list.map((v) => (
          <figure
            key={v.id}
            className="card stack"
            data-review={v.id}
            style={cssVars({ '--g': '10px', margin: 0 })}
          >
            <span aria-label={v.stars + ' of 5 stars'}>
              {'★'.repeat(v.stars)}
              {'☆'.repeat(5 - v.stars)}
            </span>
            <blockquote style={{ margin: 0 }}>“{v.text}”</blockquote>
            <figcaption className="row" style={cssVars({ '--g': '10px' })}>
              <span className="wdot">{v.who[0]}</span>
              <b className="small">{v.who}</b>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

export function HomePage() {
  const { s } = useStore()
  const authed = useSessionStore((st) => !!st.accessToken)
  const cta = useRef<HTMLDivElement>(null)
  const t = useT()
  /* while the hero buttons are on screen the top bar hides its own Book a wash, so the same buttons never show twice */
  useEffect(() => {
    const el = cta.current
    const root = document.documentElement
    if (!el || !window.IntersectionObserver) return
    const io = new IntersectionObserver(
      ([e]) => root.toggleAttribute('data-herocta', e.isIntersecting),
      {
        rootMargin: '-70px 0px 0px 0px',
      },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      root.removeAttribute('data-herocta')
    }
  }, [])
  return (
    <>
      {s.signedIn && s.requests.some((r: any) => r.mine && r.status === 'payfail') && (
        <div className="page stack" style={cssVars({ '--w': '1352px', paddingBlock: '12px 0' })}>
          <PayDue s={s} />
        </div>
      )}
      <div className="herob">
        <div className="page" style={cssVars({ '--w': '1352px', paddingBlock: 0 })}>
          <section className="hero">
            <div className="stack" style={cssVars({ '--g': '20px' })}>
              <div>
                <span className="livepill">
                  <i />
                  {t('Now washing in Palo Alto')}
                </span>
              </div>
              {t.es ? (
                <h1 className="d1" lang="es">
                  Reserva un lavado.
                  <br />
                  <span className="ul">Recupera</span> tu día.
                </h1>
              ) : (
                <h1 className="d1">
                  Book a wash.
                  <br />
                  <span className="ul">Get your</span> day back.
                </h1>
              )}
              {t.es ? (
                <p className="herosub" lang="es">
                  <b>
                    Un lavado a mano que va a donde está tu auto, desde{' '}
                    {priceTag('exterior', 'Sedan')}.
                  </b>{' '}
                  <span className="muted">
                    Dile a nuestro asistente qué necesita y recibe un precio más bajo que el de
                    otros.
                  </span>
                </p>
              ) : (
                <p className="herosub">
                  <b>A hand wash that comes to your car, from {priceTag('exterior', 'Sedan')}.</b>{' '}
                  <span className="muted">
                    Tell our AI assistant what it needs and get a price below what others charge.
                  </span>
                </p>
              )}
              <div className="row wrap herocta" ref={cta} style={cssVars({ '--g': '10px' })}>
                <Btn kind="cta" to="book">
                  {t('Book a wash for me!')}
                </Btn>
                {!authed && (
                  <Btn kind="line" to="signup">
                    Create an account
                  </Btn>
                )}
              </div>
              <div className="proof">
                <span className="avs">
                  {[
                    'detail-after',
                    'shop-after',
                    'exterior-after',
                    'detail-before',
                    'shop-before',
                  ].map((n) => (
                    <img key={n} src={`ba/${n}.jpg`} alt="" />
                  ))}
                </span>
                <span className="stack" style={cssVars({ '--g': '2px' })}>
                  <span
                    className="row stars"
                    style={cssVars({ '--g': '2px' })}
                    aria-label="5 stars"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} size={15} fill="currentColor" />
                    ))}
                  </span>
                  <span className="small nowrap" id="proof-line">
                    99+ Happy customers
                  </span>
                  <span className="xs muted">Sample figure</span>
                </span>
              </div>
            </div>
            <div className="heroimg only-d">
              <img
                src="hero-wide.jpg"
                alt="A smiling person holds up a phone showing a notification that their car has been washed"
              />
            </div>
          </section>
        </div>
      </div>
      <div
        className="page stack"
        style={cssVars({ '--w': '1352px', '--g': '64px', paddingBlock: '40px 56px' })}
      >
        <Section
          title="Before & after"
          sub="What a fresh start can look like. Illustrative images, not actual customer results."
        >
          <div className="grid bagrid" style={cssVars({ '--min': '280px', '--g': '20px' })}>
            {CARDS.map(([k, t, tags, cta]) => {
              const v = SERVICES[k]
              return (
                <A key={k} to="book" className="bacard" aria-label={`${t}. ${cta}`}>
                  <span className="bapair">
                    <span>
                      <img src={`ba/${v.img}-before.jpg`} alt={`${t}: before`} loading="lazy" />
                      <em>Before</em>
                    </span>
                    <span>
                      <img src={`ba/${v.img}-after.jpg`} alt={`${t}: after`} loading="lazy" />
                      <em>After</em>
                    </span>
                  </span>
                  <span className="bacard-b">
                    <b className="h2">{t}</b>
                    <span className="row wrap" style={cssVars({ '--g': '6px' })}>
                      {tags.map((x) => (
                        <Badge key={x}>{x}</Badge>
                      ))}
                    </span>
                    <span className="bacta-t">
                      {cta}
                      <ArrowRight size={16} />
                    </span>
                  </span>
                </A>
              )
            })}
          </div>
        </Section>
        <section className="stack" style={cssVars({ '--g': '24px' })}>
          <h2 className="h1 center">Car care you can count on</h2>
          <div className="grid bagrid3" style={cssVars({ '--min': '260px', '--g': '28px' })}>
            <div className="stack" style={cssVars({ '--g': '10px' })}>
              <div className="art mint" aria-hidden="true">
                <div className="mock">
                  <b>{BRAND.name}</b>
                  <span className="l">What does your car need?</span>
                  <span className="r">Inside & out</span>
                  <span className="l">Where is it parked?</span>
                  <span className="r">At work</span>
                  <span className="bars2">
                    <i />
                    <i />
                  </span>
                </div>
              </div>
              <h3 className="h2" style={{ fontSize: '1.2rem' }}>
                Tell us what you need
              </h3>
              <p className="muted">
                Answer a few quick questions in the chat. Our AI assistant picks the right wash for
                your car.
              </p>
            </div>
            <div className="stack" style={cssVars({ '--g': '10px' })}>
              <div className="art sky" aria-hidden="true">
                <div className="pricecard">
                  <span className="xs">Estimated exterior wash</span>
                  <span>
                    <b className="big" id="hero-price">
                      {priceTag('exterior', 'Sedan')}
                    </b>{' '}
                    <span className="xs">starting price</span>
                  </span>
                  <hr />
                  <span className="row" style={cssVars({ '--g': '10px' })}>
                    <span className="wdot">W</span>
                    <span className="grow">
                      <b className="small" style={{ display: 'block' }}>
                        Local washer
                      </b>
                      <span className="xs">Matched in about 15 minutes</span>
                    </span>
                    <Check size={18} color="#1F9D62" />
                  </span>
                </div>
              </div>
              <h3 className="h2" style={{ fontSize: '1.2rem' }}>
                See your price and washer
              </h3>
              <p className="muted">
                Know what you pay before you book. We text you who is coming and when.
              </p>
            </div>
            <div className="stack" style={cssVars({ '--g': '10px' })}>
              <div className="art">
                <img
                  src="hero-wide.jpg"
                  alt="A smiling person holds up a phone showing a notification that their car has been washed"
                  loading="lazy"
                />
              </div>
              <h3 className="h2" style={{ fontSize: '1.2rem' }}>
                Get photos when it’s done
              </h3>
              <p className="muted">
                Before and after photos land on your phone. You pay after the wash.
              </p>
            </div>
          </div>
        </section>
      </div>
      <section className="fullband">
        <div className="page stack" style={cssVars({ '--w': '860px', '--g': '20px' })}>
          <h2 className="h1 center">Common questions</h2>
          <Faq />
        </div>
      </section>
      <div
        className="page stack"
        style={cssVars({ '--w': '1352px', '--g': '24px', paddingBlock: '56px' })}
      >
        <h2 className="h1 center">What customers say</h2>
        <div className="center">
          <span className="tagx">
            Sample quotes. Replace with real, permitted customer reviews before launch.
          </span>
        </div>
        <div className="grid" style={cssVars({ '--min': '280px' })}>
          {QUOTES.map(([n, q]) => (
            <figure key={n} className="card stack" style={cssVars({ '--g': '14px', margin: 0 })}>
              <blockquote style={{ margin: 0 }}>{q}</blockquote>
              <figcaption className="row" style={cssVars({ '--g': '10px' })}>
                <span className="wdot">{n[0]}</span>
                <b className="small">{n}</b>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <ShownReviews />
      <SiteFoot />
    </>
  )
}
