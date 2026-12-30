import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Badge, Btn, Chips, Field, Input, Phase2, Section, Stripe } from '@/components/ui'
import { cssVars } from '@/lib/style'

const SW: [string, string][] = [
  ['--bg', 'Ground'],
  ['--bg-2', 'Ground 2'],
  ['--surface-2', 'Raised'],
  ['--line-2', 'Line'],
  ['--muted', 'Muted text'],
  ['--ink', 'Ink'],
  ['--mint', 'Mint'],
  ['--pink', 'Pink'],
  ['--aqua', 'Aqua'],
  ['--blue', 'Blue'],
  ['--sky', 'Sky'],
  ['--navy', 'Navy'],
  ['--cta', 'Call to action'],
  ['--ok', 'Good'],
  ['--warn', 'Warning'],
  ['--bad', 'Problem'],
]

/* design-system reference page: colours, type, buttons and the component kit */
export function DesignPage() {
  const [v, setV] = useState('SUV')
  return (
    <Page
      w="1080px"
      title="Colors, type and components"
      sub="Neutral near-black and cool grey carry the interface. Mint, pink, aqua and blue are the brand: they mark actions, progress and good news."
    >
      <Section title="Color" sub="Switch the theme from the top bar to see both sets.">
        <div className="grid" style={cssVars({ '--min': '120px', '--g': '10px' })}>
          {SW.map(([t, l]) => (
            <div key={t} className="stack" style={cssVars({ '--g': '6px' })}>
              <div
                style={{
                  height: 64,
                  borderRadius: 14,
                  background: `var(${t})`,
                  border: '1px solid var(--line)',
                }}
              />
              <b className="small">{l}</b>
              <code className="xs muted">{t}</code>
            </div>
          ))}
        </div>
        <Stripe h={70} />
      </Section>
      <Section title="Type">
        <div className="stack" style={cssVars({ '--g': '8px' })}>
          <span className="d1">
            Book a wash. <span className="ul">Get your day</span> back.
          </span>
          <span className="h1">Your car is done</span>
          <span className="h2">Quick Exterior Wash</span>
          <span>Body. A hand wash that comes to your car, from $50.</span>
          <span className="muted small">Small. Your card is only charged after the wash.</span>
          <span className="eyebrow">Section label</span>
        </div>
      </Section>
      <Section title="Buttons and choices">
        <div className="row wrap">
          <Btn kind="cta">Book a wash</Btn>
          <Btn>Continue</Btn>
          <Btn kind="ghost">Secondary</Btn>
          <Btn kind="line">Outline</Btn>
          <Btn kind="danger">Cancel this wash</Btn>
          <Btn disabled>Disabled</Btn>
        </div>
        <Chips options={['Sedan', 'SUV', 'Large SUV or truck']} value={v} onChange={setV} />
        <div className="row wrap">
          <Badge tone="warn">Needs washer</Badge>
          <Badge tone="info">Matched</Badge>
          <Badge tone="ok">Paid</Badge>
          <Badge tone="bad">Out of area</Badge>
          <Badge tone="mint">Recommended</Badge>
          <Badge tone="pink">$10 credit</Badge>
        </div>
        <div style={{ maxWidth: 360 }}>
          <Field label="Mobile number" hint="We text you updates about your wash.">
            <Input id="d-phone" type="tel" inputMode="tel" placeholder="(650) 555-0123" />
          </Field>
        </div>
      </Section>
      {/* W-23.3 (Phase 2): the washer's job screen is used outdoors, with wet hands */}
      <Phase2 block>
        <Section
          title="Job mode (washer)"
          sub="The job screen is used outdoors, in sunlight and with wet hands."
        >
          <ul
            className="small"
            id="design-jobmode"
            style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}
          >
            <li>Primary buttons are at least 56 px high.</li>
            <li>The high-contrast light theme is used, whatever the phone's theme is.</li>
            <li>The timer is larger than body text, so it can be read at arm's length.</li>
          </ul>
          <div className="row wrap">
            <button type="button" className="btn" style={{ minHeight: 56, paddingInline: 28 }}>
              Start the wash
            </button>
            <span className="big num" style={{ fontSize: '2.2rem' }}>
              12:40
            </span>
          </div>
        </Section>
      </Phase2>
      <Section title="Scale">
        <p className="muted">
          Spacing steps 4, 8, 12, 16, 20, 24, 32, 40, 56. Corners: 12 fields, 14 tiles, 20 cards, 28
          sheets, full pill for buttons and chips. Layout changes at 760, 900 and 1100 pixels.
        </p>
      </Section>
    </Page>
  )
}
