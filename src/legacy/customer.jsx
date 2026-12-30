import { ArrowLeft, ArrowRight, User, Camera, Clock, CreditCard, ShieldCheck, Sparkles, MessageSquare, Phone, Star, Car, MapPin, Bell, Globe, LogOut, RotateCcw, Plus, Check, CalendarCheck, AlertTriangle, Gift, FileText, ChevronDown, PhoneCall, RefreshCw, ShieldAlert, HandCoins, CalendarPlus, BellRing, Megaphone, LifeBuoy, Briefcase, Lock, Search, History, CloudRain, Mail, Wrench, Truck, Smartphone } from 'lucide-react'
import React, { useState, useRef, useEffect } from 'react'
import { Btn, Badge, Status, Field, Input, Seg, Chips, Switch, Row, KV, Section, Empty, Sheet, Photo, MapArt, Stripe, Face, Phase2, P2Tag, NetGuard } from '@/components/ui'
import { A, go } from '@/lib/router'
import { useStore } from '@/store/use-store'
import { useViewport } from '@/lib/hooks/use-viewport'
import { useTick } from '@/lib/hooks/use-tick'
import { initials, shortName, mmss, typePhone } from '@/lib/format'
import { priceOf, priceTag } from '@/lib/money'
import { BRAND } from '@/config/brand'
import { zipArea, PILOT } from '@/config/pilot'
import { SERVICES, EXTRAS } from '@/config/services'
import { addonsOn, pilotOnly } from '@/config/phases'
import { STATUS, FLOW } from '@/features/booking/constants'
import { needsPin, tipOpen, extrasFor, extraPending, acceptExtra, careOf, addsOf, hoursUntil } from '@/features/booking/utils/request'
import { washerOf } from '@/features/matching/utils/matching'
import { picsOf } from '@/features/washer/utils/job-photos'
import { REVIEWS } from '@/features/reviews/constants'
import { Page } from '@/components/layout/page'
import { NotFound } from '@/components/pages/not-found-page'
import { PayDue } from '@/features/booking/components/pay-due'
import { Faq } from '@/features/help/faq'
import { useT } from '@/i18n/use-t'


/* E-28.6 (Phase 2): a customer the team blocked cannot make a new booking; the reason is not shown */
export function BookBlocked() { return <Page narrow><Empty icon={AlertTriangle} title="You can’t book a wash right now" sub="Bookings are paused on this account. Our team can tell you more and help with any wash you already have."><Btn to="help">Contact our team</Btn><Btn kind="line" to="washes">My washes</Btn></Empty></Page> }
export const isBlocked = (s) => !pilotOnly(s) && !!s.signedIn && !!(s.blockedCustomers || {})[s.me.phone]



const isQuote = (r) => r.status === 'quote' || r.status === 'quoted'
/* helpers for the Phase 1 decisions of 17 Dec */
const DAY = 864e5
const doneTime = (r) => r.doneAt || r.paidAt || null
const fmtDate = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
/* 18 Dec: four sides before and after. r.before / r.after are counts (0–4), r.beforeSides / r.afterSides the sides taken. Older washes have two photos only: shown as front and back */
const SIDES = [['front', 'front'], ['back', 'back'], ['left', 'left'], ['right', 'right']]
const sidesOf = (r, at) => Array.isArray(r[at + 'Sides']) ? r[at + 'Sides'] : SIDES.slice(0, Math.min(r[at] || 0, 4)).map(([k]) => k)
const sidesShown = (r) => SIDES.slice(0, Math.max(r.before || 0, r.after || 0, sidesOf(r, 'before').length, sidesOf(r, 'after').length) > 2 || [...sidesOf(r, 'before'), ...sidesOf(r, 'after')].some((k) => k === 'left' || k === 'right') ? 4 : 2)
const ALL4 = { before: 4, beforeSides: SIDES.map(([k]) => k) }, ALL4A = { after: 4, afterSides: SIDES.map(([k]) => k) }
/* M-13.6: photos are shown for 90 days after the wash was completed */
const photosExpired = (s, r) => { const t = doneTime(r); return !!t && Date.now() - t > (s.setup.photoDays || 90) * DAY }
/* M-25.6: a credit is valid for 14 days from the day it was issued (today when the date is not known) */
const creditInfo = (s) => { const days = s.setup.couponDays || 14, at = s.me.creditAt || new Date().setHours(12, 0, 0, 0), w = s.me.creditWhy || ''
  return { days, until: fmtDate(at + days * DAY), why: /^Late washer on /.test(w) ? `Your washer was more than 15 minutes late on ${w.replace('Late washer on ', '')}.` : w ? w + '.' : '' } }
const CreditValid = ({ s }) => { const c = creditInfo(s); return <span className="small creditvalid">Valid for {c.days} days · expires {c.until}</span> }
/* S-25.4: the terms carry a version; when it changes the customer accepts again */
const TERMS_VER = '0.1'
/* S-22.4 (Phase 2): "Sample: the terms changed" (flags.termsChanged) publishes version 0.2, so the card can be seen on the profile, the wash page and the booking page */
const termsNow = (s) => !pilotOnly(s) && s.flags && s.flags.termsChanged ? '0.2' : TERMS_VER
export const TermsGate = () => { const { s, set, toast } = useStore(), TERMS_VER = termsNow(s); if (!s.signedIn || parseFloat(s.me.termsVer || 0) >= parseFloat(TERMS_VER)) return null
  return <div className="card stack termsgate" style={{ '--g': '8px' }}><span className="row top" style={{ '--g': '10px' }}><FileText size={20} /><span className="grow"><b style={{ display: 'block' }}>We updated our Terms of Service</b><span className="small">Version {TERMS_VER}. Please read and accept them again. Your washes and receipts stay as they are.</span></span></span>
    <div className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm" onClick={() => { set((p) => ({ me: { ...p.me, termsVer: TERMS_VER, termsAt: Date.now() } })); toast('Thanks. Terms accepted.') }}>Accept the terms</Btn><Btn kind="sm line" to="terms">Read the terms</Btn></div></div> }
/* round 5 (18 Dec) helpers */
const fmtStamp = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const shortDay = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
const setFlag = (set, k, v) => set((p) => ({ flags: { ...(p.flags || {}), [k]: v } }))
/* M-15.4: inside 3 hours of the start, with a washer assigned, a new time is a request to the washer */
const near3 = (r) => !!r.washerId && hoursUntil(r) < 3
/* M-4.2: a flexible booking gets its 2-hour window when a washer is assigned */
const isFlex = (r) => r.window === 'Flexible' || /flexible|any time/i.test(r.when || '')
const flexWin = (r) => r.flexWin || '2–4 PM'
/* older saved data: a cancelled wash never shows a fee (K57) */
const cancelText = (n) => (n || '').replace(/,? ?\d+% charged$/, ', not charged').replace(/: \$[\d.]+ charged$/, ', not charged')
/* K59 / M-5.1: the receipt and the reminders go by email */
/* A15: a washer's drop reads in the customer's words */
const logText = (l) => l.replace(', receipt texted', ' · receipt emailed').replace(/^Washer dropped the job.*$/, 'Your washer can’t make it: finding another one')
/* M-2.5 (Phase 2): is this address inside the pilot area? Only said when the address names a city or a ZIP */
const outOfArea = (s, a) => { const zips = (s.setup && s.setup.zips) || [], x = a || ''; if (Object.keys(PILOT).some((c) => x.toLowerCase().includes(c.toLowerCase())) || zips.some((z) => x.includes(z))) return false; return /,\s*\S+/.test(x) || /\b\d{5}\b/.test(x) }
/* M-2.7 (Phase 2): the saved card has run out while a wash is booked */
const cardExpired = (s) => { const m = /^(\d\d)\/(\d\d)$/.exec(s.me.cardExp || ''); if (!m || pilotOnly(s)) return false; const n = new Date(); return 2000 + +m[2] < n.getFullYear() || (2000 + +m[2] === n.getFullYear() && +m[1] < n.getMonth() + 1) }
const CardExpired = ({ onUpdate }) => { const { s } = useStore(), open = openWashes(s).filter((r) => !isQuote(r)); if (!s.signedIn || !cardExpired(s) || !open.length) return null
  const d = /^(Today|Tomorrow)/.exec(open[0].when || '')
  return <div className="banner warn cardexp" role="alert"><CreditCard size={18} /><span className="grow"><P2Tag /> Your card has expired and you have a wash {d ? d[1].toLowerCase() : 'on ' + open[0].when}. Update it at least 24 hours before.<span className="row wrap" style={{ marginTop: 8 }}><button type="button" className="btn sm" onClick={onUpdate}>Update card</button></span></span></div> }
/* S-26.8 (Phase 2): the session ran out; a code brings the customer back to the same screen ("Sample: session expired" = flags.sessionExpired) */
export function SessionGate() { const { s, set, toast } = useStore(), [code, setCode] = useState(''), on = !!(s.signedIn && !pilotOnly(s) && s.flags && s.flags.sessionExpired)
  if (!on) return null
  return <Sheet open onClose={() => { }} title="For your safety, sign in again"><form className="stack" onSubmit={(e) => { e.preventDefault(); if (code.length < 6) return; setFlag(set, 'sessionExpired', false); setCode(''); toast('Signed in. You’re back where you were.') }}>
    <p className="small"><P2Tag /> You’ve been away for a while. Enter the 6-digit code we texted to {s.me.phone} and you’ll come back to this screen. Nothing you booked has changed.</p>
    <Field label="Code" hint="Sample: any 6 digits work. No text is sent."><Input id="sx-again" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
    <button className="btn block" disabled={code.length < 6}>Sign in again</button>
    <button type="button" className="btn ghost" onClick={() => { set((p) => ({ signedIn: false, flags: { ...(p.flags || {}), sessionExpired: false } })); go('signin') }}>Use a different number</button></form></Sheet> }
/* M-12.6: words in a review that open a damage report */
const DMG = /scratch|dent|damage|broke|crack|chipped/i
const WashRow = ({ r, on }) => { const { s } = useStore(), w = washerOf(s, r.washerId); return <A to={(isQuote(r) ? 'quote-' : 'wash-') + r.id} className={'card tap row' + (on ? ' sel' : '')} aria-current={on ? 'true' : undefined}><span className="ic"><Car size={19} /></span>
  <span className="grow"><b style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="muted small">{r.when} · {r.car}</span>{r.cancelNote && <span className="muted xs" style={{ display: 'block' }}>{cancelText(r.cancelNote)}</span>}
    {/* M-13.1: washer and the rating given, on each completed row */}
    {r.status === 'paid' && <span className="muted small washrow-x">{w ? 'Washer: ' + shortName(w.name) : 'Washer'} · {r.rating ? <span className="nowrap" aria-label={`You rated it ${r.rating} out of 5`}><Star size={12} fill="currentColor" style={{ verticalAlign: '-1px' }} /> {r.rating} of 5, your rating</span> : 'Not rated yet'}{s.me.card ? <> · <span className="nowrap">{s.me.card}</span></> : null}</span>}</span>
  <span className="stack" style={{ '--g': '4px', alignItems: 'flex-end' }}><b className="num">{priceOf(r)}</b>{tipOpen(r) ? <Badge tone="mint">Add a tip</Badge> : <Status r={r} />}</span></A> }
const tabOf = (r) => r.status === 'cancelled' ? 'cancelled' : r.status === 'paid' ? 'past' : 'upcoming'
export function Washes({ sel }) {
  const { s } = useStore(), vp = useViewport(), wide = vp.w >= 1000
  const mine = s.requests.filter((r) => r.mine), selR = mine.find((r) => r.id === sel)
  const [tab, setTab] = useState(selR ? tabOf(selR) : 'upcoming')
  const list = mine.filter((r) => tabOf(r) === tab)
  if (!s.signedIn) return <Page narrow title="Sign in"><Empty icon={CalendarCheck} title="Sign in to see your washes" sub="Your car, places and washes are saved on your free profile."><Btn to="signin">Sign in</Btn></Empty></Page>
  const cur = wide ? (selR && tabOf(selR) === tab ? selR : list[0]) : null
  const body = <>
    {s.me.credit > 0 && <div className="card tint-pink row"><Gift size={20} /><span className="grow"><b>${s.me.credit} off your next wash</b><span className="small" style={{ display: 'block' }}>{creditInfo(s).why} It comes off automatically.</span><CreditValid s={s} /></span></div>}
    <Seg options={[['upcoming', 'Upcoming'], ['past', 'Completed'], ['cancelled', 'Cancelled']]} value={tab} onChange={setTab} />
    <div className="stack" style={{ '--g': '10px' }}>{list.length ? list.map((r) => <WashRow key={r.id} r={r} on={cur && cur.id === r.id} />) : <Empty icon={Car} title={tab === 'upcoming' ? 'No upcoming washes' : tab === 'past' ? 'No completed washes yet' : 'Nothing here yet'} sub={tab !== 'cancelled' ? 'Book one in about a minute.' : undefined}>{/* M-13.7: an empty Upcoming or Completed tab calls for the first wash */}{(tab !== 'cancelled' || !mine.length) && <Btn to="book">{mine.some((r) => r.status === 'paid') ? 'Book a wash' : 'Book your first wash'}</Btn>}</Empty>}</div></>
  if (!wide) return <Page w="760px" title="My washes" actions={<Btn kind="cta sm hide-mob" to="book">Book a wash</Btn>}>{body}</Page>
  return <Page w="1280px" title="My washes" actions={<Btn kind="cta sm hide-mob" to="book">Book a wash</Btn>}>
    <div className="md"><div className="stack">{body}</div>
      <div className="pane card">{cur ? (isQuote(cur) ? <Quote key={cur.id} id={cur.id} /> : <WashStatus key={cur.id} id={cur.id} />) : <Empty icon={Car} title="Pick a wash" sub="Its status, photos and receipt show here." />}</div></div>
  </Page>
}
export function WashRoute({ id }) { const vp = useViewport(), { s } = useStore(), r = s.requests.find((x) => x.id === id); if (r && !r.mine) return <NotFound />; return vp.w >= 1000 ? <Washes sel={id} /> : <WashStatus id={id} /> }
/* M-18.3 (Phase 2): a customer only sees their own quote. Jane's own sample quote (r1043) is added the first time it is opened */
const MY_QUOTE = { id: 'r1043', customer: 'Jane Doe', phone: '(650) 555-0123', service: 'shop', size: 'SUV', car: 'White Tesla Model Y', plate: '8ABC123', condition: 'Everyday dirt inside and out', parked: 'Home driveway or garage', address: '250 University Ave, Palo Alto', note: '', when: 'Sat, Dec 19, flexible', area: 'Palo Alto', price: 'Quote', payout: 0, status: 'quote', washerId: null, mine: true, ago: 'Just now', before: 0, after: 0, log: [['Request received', 'Just now']] }
export function QuoteRoute({ id }) { const vp = useViewport(), { s, set } = useStore(), r = s.requests.find((x) => x.id === id), mk = id === MY_QUOTE.id && !r && s.signedIn
  useEffect(() => { if (mk) set((p) => p.requests.some((x) => x.id === MY_QUOTE.id) ? {} : { requests: [{ ...MY_QUOTE, customer: p.me.name, phone: p.me.phone }, ...p.requests] }) }, [mk])
  if (mk) return null
  if (r && !r.mine) return <Page narrow back="washes"><Empty icon={Lock} title="This quote belongs to another account" sub="You can only see quotes for your own requests.">{s.signedIn ? <Btn to="washes">My washes</Btn> : <Btn to="signin">Sign in</Btn>}<Phase2><button type="button" className="btn sm ghost" onClick={() => go('quote-' + MY_QUOTE.id)}>Sample: open my own quote</button></Phase2></Empty></Page>
  return vp.w >= 1000 ? <Washes sel={id} /> : <Quote id={id} /> }

/* where the wash is, in six plain steps */
const TRACK = [['matching', 'Requested'], ['matched', 'Washer assigned'], ['enroute', 'On the way'], ['arrived', 'Arrived'], ['washing', 'Washing'], ['done', 'Done']]
export const Tracker = ({ status, onPick, t = (x) => x }) => { const at = status === 'paid' || status === 'payfail' ? 5 : TRACK.findIndex(([k]) => k === status)
  return <ol className="tracker" aria-label={'Status: ' + (TRACK[at] ? TRACK[at][1] : status)}>{TRACK.map(([k, l], n) => <li key={k} className={n < at || (n === 5 && at === 5) ? 'on' : n === at ? 'now' : ''}>{(() => { const inner = <><span className="tk-dot">{(n < at || (n === 5 && at === 5)) && <Check size={12} strokeWidth={3} />}</span><span className="tk-l">{t(l)}</span></>
    return onPick ? <button type="button" className="tk-btn" aria-label={'Prototype: show the ' + l + ' screen'} aria-current={n === at ? 'step' : undefined} onClick={() => onPick(k)}>{inner}</button> : inner })()}</li>)}</ol> }
/* card form, Stripe-style. Sample: nothing leaves the page; only the brand and last 4 digits are kept */
const luhn = (n) => { let s = 0; n.split('').reverse().forEach((d, i) => { let x = +d; if (i % 2) { x *= 2; if (x > 9) x -= 9 } s += x }); return s % 10 === 0 }
export function CardSheet({ open, onClose, onDone, cta = 'Add card', keepOption }) {
  /* M-2.6: the keep-my-card box starts unchecked */
  const [keepIt, setKeepIt] = useState(false)
  /* M-5.6: the bank says no. The card is not saved and nothing is sent; after the second time the team is told */
  const { s, set } = useStore(), [declines, setDeclines] = useState(0)
  const bankNo = () => { const n = declines + 1; setDeclines(n); setErr('Your bank declined this card. Try another card.')
    if (n === 2) set((p) => ({ messages: [{ id: 'm' + Date.now() + 'b', name: p.me.name, topic: 'Card declined twice', phone: p.me.phone, ago: 'Just now', open: true, thread: [['them', `The bank declined ${p.me.name}’s card twice while adding it. Nothing was booked or charged. Get back to them.`]] }, ...p.messages] })) }
  const [num, setNum] = useState(''), [exp, setExp] = useState(''), [cvc, setCvc] = useState(''), [zip, setZip] = useState(''), [err, setErr] = useState('')
  const digits = num.replace(/\D/g, ''), brand = /^4/.test(digits) ? 'Visa' : /^5[1-5]/.test(digits) ? 'Mastercard' : /^3[47]/.test(digits) ? 'Amex' : 'Card'
  const save = (e) => { e.preventDefault(); const [mm, yy] = exp.split('/').map((x) => +x)
    if (digits.length < 15 || !luhn(digits)) return setErr('Check the card number.'); if (!mm || mm > 12 || !yy || 2000 + yy < new Date().getFullYear()) return setErr('Check the expiry date (MM/YY).'); if (cvc.length < 3) return setErr('Check the security code.'); if (zip.length < 5) return setErr('Add the billing ZIP code.')
    onDone(`${brand} ending ${digits.slice(-4)}`, keepIt); setNum(''); setExp(''); setCvc(''); setZip(''); setErr('') }
  return <Sheet net open={open} onClose={onClose} title="Add a card"><form className="stack cardform" autoComplete="on" onSubmit={save}>
    <Field label="Card number"><Input id="cc-num" inputMode="numeric" autoComplete="cc-number" placeholder="1234 1234 1234 1234" value={num} onChange={(e) => { setNum(e.target.value.replace(/[^\d ]/g, '').replace(/(\d{4})(?=\d)/g, '$1 ').slice(0, 23)); setErr('') }} /></Field>
    <div className="fgrid"><Field label="Expiry"><Input id="cc-exp" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" value={exp} onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setExp(v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v); setErr('') }} /></Field>
      <Field label="Security code"><Input id="cc-cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" value={cvc} onChange={(e) => { setCvc(e.target.value.replace(/\D/g, '').slice(0, 4)); setErr('') }} /></Field></div>
    <Field label="Billing ZIP code"><Input id="cc-zip" inputMode="numeric" autoComplete="postal-code" placeholder="94301" value={zip} onChange={(e) => { setZip(e.target.value.replace(/\D/g, '').slice(0, 5)); setErr('') }} /></Field>
    {err && <span className="err" role="alert">{err}</span>}
    {declines >= 2 && <div className="banner bankhelp" role="status"><LifeBuoy size={18} /><span>Still not working? We’ve told our team; they’ll get back to you.</span></div>}
    {keepOption && <label className="ck"><input id="cc-keep" type="checkbox" checked={keepIt} onChange={(e) => setKeepIt(e.target.checked)} /><span>Keep my card on my {BRAND.name} profile for next time</span></label>}
    <button className="btn block">{cta}</button>
    <button type="button" className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={bankNo}>Sample: the bank declines this card</button>
    <span className="muted xs row top" style={{ '--g': '6px' }}><Lock size={14} style={{ flex: 'none', marginTop: 2 }} />Your card is only charged after the wash. Stripe keeps it; WashCarts sees the last 4 digits. Sample: use 4242 4242 4242 4242, any future date and any CVC. Nothing is charged.</span>
  </form></Sheet>
}
const WHY = ['Not the person in the profile photo', 'Different name or car than shown', 'They’re acting unsafe or rude', 'They arrived very late', 'I just don’t feel comfortable', 'They’re damaging my car', 'Something else']
const HEAD = { payfail: ['We couldn’t charge your card', 'Your wash is done. Update your card to finish paying.'], matching: ['Finding your washer', 'We’ll text you who is coming within 15 minutes.'], matched: ['is confirmed', 'You’ll get a text when they’re on the way.'], enroute: ['is on the way', 'About 10 minutes away.'], arrived: ['is here', 'At your car now.'], washing: ['is washing your car', 'About 30 minutes. Photos are coming.'], done: ['Your car is done', 'Here are your photos. We’re charging your card now.'], paid: ['Your car is done', 'Here are your photos and receipt.'], cancelled: ['This wash was cancelled', ''], out: ['We’re confirming your price', 'You’re outside our pilot area, so a person on our team finds a washer and texts you a confirmed price, usually within a few hours.'] }
const WINS = ['8–10 AM', '10 AM–12 PM', '12–2 PM', '2–4 PM', '4–6 PM']
/* M-32.2: what can be wrong after a wash */
const ISSUES = ['A spot was missed', 'Something was damaged', 'Something is missing from my car', 'I was charged wrong']
const SLOTS = ['Tomorrow, 10 AM–12 PM', 'Tomorrow, 2–4 PM', 'Friday, 2–4 PM', 'Saturday, 9–11 AM']
const dayLabel = (v) => new Date(v + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const isoDay = (n) => { const t = new Date(); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10) }
/* a tip goes on top of the washer's open weekly payout */
const addTip = (set, r, tip) => set((p) => ({ payouts: p.payouts.map((x) => !x.paid && x.washerId === r.washerId ? { ...x, amount: x.amount + tip, jobs: x.jobs.includes(r.id) ? x.jobs : [...x.jobs, r.id] } : x) }))
/* tip: No tip, $5, $10 or $15, all of it to the washer (WashCarts fiyat ve kurallar: kesin) */
export const TipPicker = ({ value, onChange }) => <Chips options={['No tip', '$5', '$10', '$15']} value={value ? '$' + value : 'No tip'} onChange={(v) => onChange(v === 'No tip' ? 0 : Number(v.slice(1)))} />
export function WashStatus({ id }) {
  const { s, req, set, toast } = useStore(), t = useT()
  const r = s.requests.find((x) => x.id === id)
  const [tipMore, setTipMore] = useState(false), [pendWhen, setPendWhen] = useState(null)
  const [sheet, setSheet] = useState(null), [stars, setStars] = useState(0), [tip, setTip] = useState(0), [note, setNote] = useState(''), [again, setAgain] = useState('Yes, send again'), [issue, setIssue] = useState('')
  const [shot, setShot] = useState(0), [rphoto, setRphoto] = useState(0), [pub, setPub] = useState(false), [rt, setRt] = useState(''), [booked, setBooked] = useState(null), [own, setOwn] = useState(false), [pday, setPday] = useState(''), [pwin, setPwin] = useState(''), [why, setWhy] = useState(''), [plate, setPlate] = useState(''), [t0] = useState(() => Date.now()), [xAccess, setXAccess] = useState(''), [xVal, setXVal] = useState(false), [xK, setXK] = useState('')
  const IX0 = { photos: 0, wide: false, close: false, val: '', text: '', pick: '', slot: '', done: null }, [ix, setIx] = useState(IX0), [kc, setKc] = useState(false), [kw, setKw] = useState(''), [cm, setCm] = useState('')
  useTick(1000)
  if (!r) return <NotFound />
  const w = washerOf(s, r.washerId), i = FLOW.indexOf(r.status), first = w ? w.name.split(' ')[0] : '', who = w ? shortName(w.name) : 'your washer'
  const [h, sub0] = HEAD[r.status] || ['', '']
  /* K59: only "booking confirmed" and "wash complete" are routine texts; on the way and arrived go by email and show here. A13: no minute promise for a special-care job */
  const care = careOf(r)
  const sub = r.status === 'matching' && care ? 'Our team is finding a washer with the right kit for your car. We’ll text you when one accepts.' : r.status === 'matched' ? `We email you when ${first || 'your washer'} is on the way. This page updates live.` : r.status === 'enroute' ? 'About 10 minutes away. Emailed to you.' : r.status === 'arrived' ? 'At your car now. Emailed to you.' : /* E-15.9 */ r.status === 'cancelled' && (r.cancelBy === 'team' || /^Cancelled by the team/.test(r.cancelNote || '')) ? 'We had to cancel this wash. Nothing was charged.' : sub0
  const advance = () => { const n = FLOW[i + 1]; if (!n) return; const wid = r.washerId || ((r.excluded || []).includes('w1') ? 'w2' : 'w1'), nm = washerOf(s, wid).name.split(' ')[0]
    req(r.id, { status: n, washerId: wid, ...(n === 'washing' ? { ...ALL4, pinOk: true } : {}), ...(n === 'done' ? ALL4A : {}) }, { matched: nm + ' accepted', enroute: nm + ' is on the way', arrived: nm + ' has arrived', washing: 'Wash started, before photos added', done: 'Wash complete, after photos and receipt sent' }[n])
    /* M-4.2: a flexible booking gets its window when the washer is assigned; the customer is emailed */
    if (n === 'matched' && isFlex(r)) req(r.id, { flexWin: flexWin(r) }, `Emailed the time: ${nm} comes ${flexWin(r)}`) }
  const live = ['matched', 'enroute', 'arrived', 'washing'].includes(r.status), over = ['done', 'paid'].includes(r.status), before = ['matched', 'enroute', 'arrived'].includes(r.status)
  const NEXT = { matching: 'A washer accepts', matched: 'The washer heads out', enroute: 'The washer arrives', arrived: needsPin(r) && !r.pinOk ? 'The washer enters your PIN and starts' : 'The washer takes photos and starts', washing: 'The washer finishes' }
  const pin = needsPin(r) && before && !r.pinOk
  const jump = (k) => { const n = FLOW.indexOf(k), wid = r.washerId || ((r.excluded || []).includes('w1') ? 'w2' : 'w1'), nm = washerOf(s, wid).name.split(' ')[0]
    const STEPLOG = [[1, nm + ' accepted'], ...(isFlex(r) ? [[1, `Emailed the time: ${nm} comes ${flexWin(r)}`]] : []), [2, nm + ' is on the way'], [3, nm + ' has arrived'], [4, needsPin(r) ? 'PIN checked, wash started' : 'Wash started, before photos added'], [5, 'Wash complete, after photos and receipt sent']]
    const FLOWLOG = /accepted$| is on the way$| has arrived$|^PIN checked|^Wash started|^Wash complete|^Card charged|^Emailed the time/
    const log = [...r.log.filter(([l]) => !FLOWLOG.test(l)), ...STEPLOG.filter(([m]) => m <= n).map(([, l]) => [l, 'Just now'])]
    set((p) => ({ requests: p.requests.map((x) => x.id === r.id ? { ...x, status: k, washerId: n === 0 ? null : wid, since: n === 0 ? Date.now() : x.since, pinOk: n >= 4, before: n >= 4 ? 2 : 0, after: n >= 5 ? 2 : 0, paidAt: undefined, noShow: undefined, noOne: undefined, flexWin: n >= 1 && isFlex(x) ? flexWin(x) : undefined, log } : x) })) }
  const close = () => { setSheet(null); setOwn(false); setPday(''); setPwin(''); setWhy(''); setPendWhen(null); setIx(IX0); setIssue('') }
  /* S-15.5: more than 15 minutes late = an apology and a $10 credit, added without the customer asking */
  const lateAmt = s.setup.lateCredit || 10, lateMin = r.lateMin || (() => { const m = r.log.map(([l]) => /(\d+) minutes late/.exec(l)).find(Boolean); return m ? +m[1] : 0 })()
  const markLate = (m) => { req(r.id, { lateMin: m }, `${first || 'Washer'} is ${m} minutes late: $${lateAmt} credit added, customer told`)
    set((p) => ({ me: { ...p.me, credit: (p.me.credit || 0) + lateAmt, creditAt: Date.now(), creditWhy: 'Late washer on ' + fmtDate(Date.now()).replace(/, \d+$/, '') }, issues: [{ id: 'i' + Date.now(), kind: 'Late washer', req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, note: `Washer ${m} minutes late. $${lateAmt} credit added automatically.`, status: 'Credit issued', ago: 'Just now', notes: [] }, ...p.issues] })); toast(`Sorry for the wait. $${lateAmt} credit added.`) }
  /* S-15.7: rain = a free move to another time; both sides are told */
  const rainMove = (v) => { req(r.id, { when: v, rain: false, rainMoved: true, proposed: null, declined: null, startAt: Date.now() + 24 * 36e5 }, `Moved for rain to ${v}: no fee`); if (w) req(r.id, {}, `${first} told by email about the new time`); close(); toast(`Moved to ${v}. No fee.${w ? ` We told ${first} too.` : ''}`) }
  /* S-15.6: the washer didn't come. We look for another washer for the same time; if nobody is free the customer picks a new time and gets a credit. Nothing is charged */
  const lost = washerOf(s, r.droppedBy || (r.excluded || []).slice(-1)[0]), lostName = lost ? lost.name.split(' ')[0] : 'Your washer'
  const noShow = () => { req(r.id, { status: 'matching', since: Date.now(), washerId: null, excluded: [...(r.excluded || []), r.washerId], noShow: true, proposed: null, declined: null }, `${first} can’t make it: finding another washer for the same time`)
    set((p) => ({ issues: [{ id: 'i' + Date.now(), kind: 'Washer didn’t come', urgent: true, req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, note: 'Find another washer for the same time. If nobody is free: new time and a credit. Nothing is charged.', status: 'Open', ago: 'Just now', notes: [] }, ...p.issues] })); toast('Sorry about that. We’re finding another washer.') }
  const noOne = () => { req(r.id, { noOne: true }, `Nobody is free at that time: $${lateAmt} credit added, nothing charged`); set((p) => ({ me: { ...p.me, credit: (p.me.credit || 0) + lateAmt, creditAt: Date.now(), creditWhy: 'No washer could come on ' + shortDay(Date.now()) } })) }
  const newTime = (v) => { req(r.id, { when: v, noOne: false, noShow: false, droppedBy: undefined, newTime: undefined, since: Date.now(), startAt: Date.now() + 24 * 36e5 }, 'New time picked: ' + v); toast(`Moved to ${v}. Nothing was charged.`) }
  /* M-15.3: the washer can't make the new time (more than 3 hours ahead): keep them, re-match for the new time, or cancel. All free */
  const rematch = () => { req(r.id, { status: 'matching', since: Date.now(), washerId: null, when: r.declined, excluded: [...(r.excluded || []), r.washerId], declined: null, proposed: null, startAt: Date.now() + 24 * 36e5 }, `Time changed to ${r.declined}: finding another washer, no fee`); toast('Finding another washer for the new time. No fee.') }
  /* M-15.2: after the wash has started the customer can stop it and pays only for the part that was done (K57, Customer Terms §5) */
  const stopWash = () => { req(r.id, { status: 'cancelled', hold: false, stoppedMid: true, cancelNote: 'Stopped by you after it started: final amount by email' }, 'Stopped by customer after the wash started: team reviews the part that was done')
    set((p) => ({ issues: [{ id: 'i' + Date.now(), kind: 'Wash stopped by the customer', req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, note: 'Stopped after the wash started. Review the part that was done and email the final amount.', status: 'Open', ago: 'Just now', notes: [] }, ...p.issues] })); close(); toast('Wash stopped. We email you the final amount.') }
  /* M-5.1: the receipt goes by email */
  const emailAgain = () => { req(r.id, {}, 'Receipt emailed again to ' + s.me.email); toast('Receipt emailed to ' + s.me.email) }
  /* M-16.6: a report more than 24 hours after the wash is still taken; the team decides */
  const lateRep = !!doneTime(r) && Date.now() - doneTime(r) > DAY
  const newIssue = (o) => ({ id: 'i' + Date.now(), req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, status: 'Open', ago: 'Just now', notes: [], late: lateRep || undefined, ...o, note: o.note + (lateRep ? ' Reported more than 24 hours after completion: team decides.' : '') })
  const toTeam = (topic, text) => ({ id: 'm' + Date.now(), name: r.customer, topic, phone: r.phone, ago: 'Just now', req: r.id, open: true, thread: [['them', text]] })
  const said = ix.text.trim() ? `“${ix.text.trim()}” ` : ''
  /* M-12.4: a free re-wash asked for after a low rating */
  const askRewash = () => { req(r.id, { rewashAsked: true }, 'Free re-wash requested after a low rating'); set((p) => ({ issues: [newIssue({ kind: 'Re-wash request', note: `Requested after a ${r.rating}-star rating.${r.review ? ` “${r.review}”` : ''}` }), ...p.issues] })); toast('Requested. We’ll text you to set a time.') }
  /* M-32.2: a missed spot is settled by the customer at once: a free re-wash at a time they pick, or a $10 credit */
  const spotRewash = () => { const nid = 'r' + (1070 + s.requests.length), iid = 'i' + Date.now()
    set((p) => ({ requests: [{ ...r, id: nid, rewashOf: r.id, price: 'Free re-wash', status: 'matching', since: Date.now(), washerId: null, when: ix.slot, startAt: undefined, before: 0, after: 0, rating: undefined, review: undefined, again: undefined, publicOk: undefined, reviewPhotos: undefined, tip: undefined, pretip: undefined, paidAt: undefined, doneAt: undefined, pinOk: undefined, extra: undefined, lateMin: undefined, rewashAsked: undefined, dmgReported: undefined, ago: 'Just now', log: [[`Free re-wash of ${r.id}, chosen by the customer`, 'Just now']] }, ...p.requests],
      issues: [{ ...newIssue({ kind: 'A spot was missed', note: `${said}${ix.photos} photo added. Customer chose a free re-wash: ${ix.slot}.` }), id: iid, status: 'Re-wash booked', rewash: nid }, ...p.issues] }))
    req(r.id, {}, `Spot missed: customer chose a free re-wash (${ix.slot})`); setIx({ ...ix, done: { k: 'rewash', id: nid, when: ix.slot } }) }
  const spotCredit = () => { set((p) => ({ me: { ...p.me, credit: (p.me.credit || 0) + 10, creditAt: Date.now(), creditWhy: 'A spot was missed on your wash of ' + (r.ago || r.when) }, issues: [{ ...newIssue({ kind: 'A spot was missed', note: `${said}${ix.photos} photo added. Customer chose a $10 credit.` }), status: 'Credit issued', credit: 10 }, ...p.issues] }))
    req(r.id, {}, 'Spot missed: customer chose a $10 credit'); setIx({ ...ix, done: { k: 'credit' } }) }
  const sendIssue = () => {
    if (issue === ISSUES[1]) { const ph = [ix.wide && 'wide photo', ix.close && 'close-up photo'].filter(Boolean).join(' and ') || 'no photos yet, ask by text'
      set((p) => ({ issues: [newIssue({ kind: 'Damage report', urgent: true, photos: (ix.wide ? 1 : 0) + (ix.close ? 1 : 0), note: `${said}Reported from the wash page (${ph}). Compare with the before photos and call the customer.` }), ...p.issues], messages: [toTeam('Damage or a missing item', `Damage reported for ${r.id} (${ph}). ${said}`), ...p.messages] })); req(r.id, {}, 'Damage report sent to the team') }
    else if (issue === ISSUES[2]) { const tl = r.log.map(([l, t]) => `${t}: ${l}`)
      set((p) => ({ issues: [newIssue({ kind: 'Missing item', urgent: true, valuables: ix.val, valuablesAt: r.valuablesAt, timeline: r.log, note: `${said}Valuables removed before the wash: ${ix.val}.${r.valuablesAt ? ' Valuables notice accepted at booking.' : ''} Job timeline attached (${tl.length} updates): ${tl.join(' · ')}` }), ...p.issues], messages: [toTeam('Damage or a missing item', `Missing item reported for ${r.id}. Valuables removed before the wash: ${ix.val}. ${said}`), ...p.messages] })); req(r.id, {}, 'Missing item reported: valuables answer and job timeline attached') }
    else { set((p) => ({ issues: [newIssue({ kind: issue, note: `${said}Reported from the wash page.${ix.photos ? ` ${ix.photos} photo added.` : ''}` }), ...p.issues] })); req(r.id, {}, `Reported to the team: ${issue}`) }
    setIx({ ...ix, done: { k: 'team', kind: issue } }) }
  /* D15: a time with a saving was booked; moving it loses the saving, so ask first */
  const save$ = r.slotSave || 0
  const pickTime = (v, apply) => { if (save$ > 0 && !pendWhen) return setPendWhen({ v, apply }); apply(v) }
  /* a time the customer picks: applied at once while nobody is assigned, otherwise the washer confirms it */
  const propose = (when) => { if (!r.washerId) { req(r.id, { when }, 'Time changed to ' + when); toast('Time updated') } else { req(r.id, { proposed: when, declined: null }, `You asked to move it to ${when}`); toast(`Sent to ${first}. Your time stays until they confirm.`) } close() }
  const swapNow = (reason) => { req(r.id, { status: 'matching', since: Date.now(), washerId: null, excluded: [...(r.excluded || []), r.washerId], swapped: true, proposed: null, declined: null, hold: false, caseStep: 3 }, `Different washer requested: ${reason}`); set((p) => ({ issues: p.issues.map((x) => x.req === r.id && x.status === 'Open' && x.urgent ? { ...x, status: 'Different washer sent' } : x) })); toast('Finding you a different washer. No charge.') }
  const swap = () => { const en = r.status === 'enroute'
    const n = (r.swaps || 0) + 1
    req(r.id, { status: 'matching', since: Date.now(), washerId: null, excluded: [...(r.excluded || []), r.washerId], swapped: true, swaps: n, proposed: null, declined: null, hold: false }, `You asked for a different washer (${n} of 3): ${why}`)
    if (n >= 3) set((p) => ({ messages: [{ id: 'm' + Date.now() + 'c', name: r.customer, topic: 'Changed washer 3 times: call the customer', phone: r.phone, ago: 'Just now', req: r.id, open: true, thread: [['them', `Third washer change for ${r.id}. Call ${r.customer} and ask why.`]] }, ...p.messages] }))
    if (en) set((p) => ({ messages: [{ id: 'm' + Date.now(), name: r.customer, topic: 'Changed washer while on the way', phone: r.phone, ago: 'Just now', req: r.id, open: true, thread: [['them', `Asked for a different washer while ${w.name} was on the way. Reason: ${why}.`]] }, ...p.messages] }))
    close(); toast('Finding you a different washer. No charge.') }
  const stop = () => { req(r.id, { hold: true, holdWhy: why, caseStep: 1 }, `You didn’t share your PIN: ${why}. Our team is calling you`)
    set((p) => ({ issues: [{ id: 'i' + Date.now(), kind: 'PIN not shared: ' + why, urgent: true, req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, note: (note.trim() ? `“${note.trim()}” ` : '') + 'Call the customer now.', photos: shot, status: 'Open', ago: 'Just now', notes: [] }, ...p.issues] }))
    close(); toast('Paused. We’re calling you now.') }
  /* SAME-AGAIN (mockup 31, demo 03-10): "book this again" is a full page: one summary card, time chips, one Confirm button */
  const AGAIN_TIMES = ['Tomorrow, 10 AM–12 PM', 'Friday, 2–4 PM', 'Saturday, 9–11 AM']
  const sameWasher = !!w && !(s.me.blocked || []).includes(r.washerId)
  const openAgain = () => { setRt(AGAIN_TIMES[0]); setBooked(null); setSheet('again'); window.scrollTo(0, 0) }
  const leaveAgain = () => { close(); setRt(''); setBooked(null) }
  const confirmAgain = () => { const v = rt; const nid = 'r' + (1050 + s.requests.length); set((p) => ({ requests: [{ ...r, id: nid, when: v, status: 'matching', since: Date.now(), washerId: null, before: 0, after: 0, rating: undefined, tip: undefined, paidAt: undefined, pinOk: undefined, excluded: undefined, swapped: undefined, pin: String(1000 + Math.floor(Math.random() * 9000)), ago: 'Just now', price: typeof r.price === 'number' ? r.price - p.me.credit : r.price, review: undefined, again: undefined, publicOk: undefined, reviewPhotos: undefined, extra: undefined, rewashOf: undefined, hold: false, caseStep: undefined, log: [['Request received', 'Just now'], ...(p.me.credit ? [[`$${p.me.credit} coupon applied`, 'Just now']] : [])] }, ...p.requests], me: { ...p.me, credit: 0 } })); setBooked({ id: nid, when: v }) }
  if (sheet === 'again') { const total = typeof r.price === 'number' ? '$' + Math.max(0, r.price - s.me.credit) : priceOf(r)
    return <div className="page stack narrow samepage" style={{ '--g': '18px' }}>
      <div className="row top" style={{ '--g': '8px' }}><button type="button" className="btn icon" aria-label="Back" style={{ marginLeft: -10 }} onClick={leaveAgain}><ArrowLeft size={20} /></button>
        <div><h1 className="h1">{booked ? 'Booked! Your wash is on the way.' : 'Same wash again?'}</h1>{!booked && <p className="muted" style={{ marginTop: 4 }}>Everything is filled in from last time. Just pick a time.</p>}</div></div>
      {booked ? <><div className="card row top"><span className="ic" style={{ background: 'var(--ok)', color: '#fff' }}><Check size={18} /></span><span><b style={{ display: 'block' }}>{SERVICES[r.service].name}, {booked.when}</b><span className="small muted">We’ll text you when your washer is matched. Your card is only charged after the wash.</span></span></div>
          <Btn onClick={() => { const id = booked.id; leaveAgain(); go('wash-' + id) }}>See this wash</Btn><Btn kind="ghost" onClick={() => { leaveAgain(); go('account') }}>Back to my profile</Btn></>
        : <><div className="card sameagain"><span className="eyebrow">Your wash</span>
            <div className="sa-row"><span><b>{SERVICES[r.service].name}</b><span className="muted small">{[r.car, ...addsOf(r).map((a) => '+ ' + a)].join(' · ')}</span></span><b className="num">{priceOf(r)}</b></div>
            {s.me.credit > 0 && <div className="sa-row"><span><b>Coupon</b><span className="muted small">{s.me.creditWhy || 'Credit on your profile'}</span></span><b className="num">−${s.me.credit}</b></div>}
            <div className="sa-row"><span><b>Total</b><span className="muted small">Only charged after the wash</span></span><b className="num">{total}</b></div>
            <div className="sa-row"><span><b>{r.address}</b><span className="muted small">{[r.parked, r.note].filter(Boolean).join(' · ')}</span></span></div>
            <div className="sa-row"><span><b>{s.me.card}</b><span className="muted small">Stored by Stripe</span></span></div></div>
          <Chips options={AGAIN_TIMES} value={rt} onChange={setRt} />
          {sameWasher && <span className="muted small">We’ll send {first} again if they’re free at that time.</span>}
          <div className="stickycta"><Btn kind="block" disabled={!rt} onClick={confirmAgain}>Confirm wash</Btn></div></>}
    </div> }
  /* DONE-CHAT (D18, mockup 25, demo 03-01): a finished wash reads as a conversation with the assistant: photos, receipt line, rating, tip, then what next */
  const sendRating = () => { const dmg = DMG.test(note); req(r.id, { rating: stars, tip, review: note.trim() || undefined, again, publicOk: pub, reviewPhotos: rphoto, dmgReported: dmg || undefined }, dmg ? 'Damage mentioned in the review: damage report opened' : stars <= 3 ? `Low rating (${stars} stars): team notified` : undefined); if (r.washerId) set((p) => ({ me: again === 'Yes, send again' ? { ...p.me, preferred: r.washerId, blocked: (p.me.blocked || []).filter((x) => x !== r.washerId) } : { ...p.me, blocked: [...new Set([...(p.me.blocked || []), r.washerId])], preferred: p.me.preferred === r.washerId ? null : p.me.preferred } })); if (tip) { addTip(set, r, tip); req(r.id, {}, `Tip charged: $${tip} (separate charge)`) } if (dmg || stars <= 3) set((p) => ({ issues: [{ id: 'i' + Date.now(), kind: dmg ? 'Damage report' : `Low rating (${stars}★)`, urgent: dmg, req: r.id, who: r.customer, phone: r.phone, washer: w ? w.name : '', washerId: w ? w.id : null, note: (dmg ? 'Mentioned in the review. ' : '') + (note.trim() ? `“${note.trim()}”` : 'No comment'), status: 'Open', ago: 'Just now', notes: [] }, ...p.issues] })); toast(dmg ? 'Thanks. We opened a damage report and will follow up.' : stars <= 3 ? 'Sorry it wasn’t great. Our team has been notified.' : tip ? `Thanks. $${tip} goes to ${first}.` : 'Thanks for the rating') }
  const paid = r.status === 'paid', money = typeof r.price === 'number' ? '$' + r.price.toFixed(2) : priceOf(r)
  const doneChat = over && (() => { const bp = picsOf(r, 'before'), ap = picsOf(r, 'after')
    return <div className="donechat">
      <div className="row top dc-who" style={{ '--g': '8px' }}>{w && <Face id={w.id} size={36} />}<div className="b bot">{w ? who : 'Your washer'} finished your {SERVICES[r.service].name}.{w ? <span className="muted small dc-sub"><Star size={12} fill="currentColor" style={{ verticalAlign: '-1px', marginRight: 3 }} />{w.rating || 'New'} · {w.jobs} washes · background checked</span> : null}</div></div>
      {/* M-13.6: after 90 days the photos are no longer shown; the receipt and history stay */}
      {photosExpired(s, r) ? <div className="b bot photo-expired"><span>Photo access for this service has expired. Your service history and receipt remain available. <A to="help" className="lnk">Contact Support</A> if you have an issue or a data access request.</span></div>
        : <><div className="dc-photos wide" aria-label="Before and after photos">{sidesShown(r).map(([k, l]) => <React.Fragment key={k}><Photo label={'Before · ' + l} full={sidesOf(r, 'before').includes(k)} /><Photo label={'After · ' + l} full={sidesOf(r, 'after').includes(k)} clean /></React.Fragment>)}{bp.map((x) => <Photo key={x.id} full dmg label={`${x.what} · ${x.where}`} />)}{ap.map((x) => <Photo key={x.id} full clean label={x.where} />)}</div>
          {bp.length > 0 && <span className="muted xs wide">{who} photographed damage that was already on your car before the wash{bp.some((x) => x.note) ? ': ' + bp.filter((x) => x.note).map((x) => `${x.where.toLowerCase()}, ${x.note}`).join('; ') : ''}.</span>}</>}
      <div className="card dc-receipt"><div className="row between"><b>{paid ? 'Paid' : 'Charging your card'}</b><b className="num">{money}</b></div>
        <span className="small muted">{SERVICES[r.service].name}, {r.car} · {s.me.card} · charged after the wash</span>
        {/* M-5.3: a tip after the wash is its own charge; a tip from booking rides with the wash */}
        {r.pretip > 0 && <span className="small muted">Tip ${r.pretip} · charged with the wash</span>}
        {r.tip > 0 && <span className="small muted tipline">Tip ${r.tip} · charged separately to {s.me.card} · all of it goes to {first || 'your washer'}</span>}
        {/* M-5.1 */}
        {paid && (s.me.email ? <span className="small rcpt-mail"><Mail size={14} />Receipt emailed to {s.me.email} <button type="button" className="lnk" onClick={emailAgain}>Email it again</button></span>
          : <button type="button" className="lnk small rcpt-mail" onClick={() => setSheet('email')}><Mail size={14} />Add an email to get your receipt</button>)}</div>
      {paid && <div className="b bot">How was your wash?</div>}
      {paid && r.rating && <>
        <div className="dc-me"><b className="small muted">Your review</b><span className="row" style={{ '--g': '2px' }} aria-label={`You rated it ${r.rating} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={22} fill={n <= r.rating ? 'currentColor' : 'none'} />)}</span></div>
        {r.review && <div className="b me">{r.review}</div>}
        {/* M-12.6 */}
        {r.dmgReported && <div className="banner warn dmgnote wide"><AlertTriangle size={18} /><span>You mentioned damage, so we opened a damage report. Our team looks at the before and after photos and will follow up with you by text.</span></div>}
        {/* M-12.4 */}
        {r.rating <= 3 && (r.rewashAsked ? <div className="banner ok lownote wide"><Check size={18} /><span>Free re-wash requested. Our team texts you to set a time.</span></div>
          : <div className="banner lownote wide"><AlertTriangle size={18} /><span className="grow">Sorry this wash wasn’t right. Our team has been notified.<span className="row wrap" style={{ marginTop: 8 }}><button className="btn sm" onClick={askRewash}>Request a free re-wash</button></span></span></div>)}
        {r.again && <div className="b bot">{r.again === 'Yes, send again' ? `You asked us to send ${first} again when they’re free.` : `We won’t send ${first} to you again.`}</div>}
        {r.publicOk && <span className="muted small wide">You allowed WashCarts to show this review{r.reviewPhotos ? ' and photo' : ''} on its website. <button className="lnk" onClick={() => { req(r.id, { publicOk: false }, 'Review taken off the website at the customer’s request'); toast('Removed from the website') }}>Remove it</button></span>}
        {/* the tip comes right after the rating: given, or still open for 24 hours */}
        {r.tip > 0 ? <div className="b bot">Thank you! You tipped {first} ${r.tip}. All of it went to them.</div>
          : tipOpen(r) ? <><div className="b bot">Add a tip for {first}? 100% goes to them. Open for 24 hours after the wash.</div>
            <div className="dc-pick wide"><TipPicker value={tip} onChange={setTip} />{tip > 0 && <Btn kind="sm" icon={HandCoins} onClick={() => { req(r.id, { tip }, `Tip charged: $${tip} (separate charge)`); addTip(set, r, tip); toast(`Thanks. $${tip} goes to ${first}.`) }}>Add ${tip} tip</Btn>}</div></> : null}</>}
      {paid && !r.rating && <>
        <div className="row dc-stars" style={{ '--g': '4px' }}>{[1, 2, 3, 4, 5].map((n) => <button key={n} className="btn icon" aria-label={`${n} stars`} onClick={() => setStars(n)}><Star size={28} fill={n <= stars ? 'currentColor' : 'none'} /></button>)}</div>
        {/* M-12.5: no rating blocks nothing; one reminder only */}
        {stars === 0 && <span className="muted small ratenote">Rating is optional. {s.me.rateAsk === false ? 'Rating requests are off in your settings, so we won’t remind you.' : 'We’ll remind you once, 24 hours later.'}</span>}
        {stars > 0 && <>
          {r.pretip > 0 ? <><div className="b bot">You tipped {first} ${r.pretip} when you booked. Thank you!</div>{tipMore ? <div className="dc-pick wide"><TipPicker value={tip} onChange={setTip} /></div> : <button type="button" className="lnk small" style={{ alignSelf: 'flex-start' }} onClick={() => setTipMore(true)}>Add more</button>}</>
            : <><div className="b bot">Add a tip for {first}? 100% goes to them. You can also add it later, for 24 hours.</div><div className="dc-pick wide"><TipPicker value={tip} onChange={setTip} /></div></>}
          <div className="b bot">Anything you want to add? It’s optional.</div>
          <div className="stack dc-form wide" style={{ '--g': '10px' }}>
            <textarea id="rate-note" className="input" rows={2} placeholder="Anything you want to add?" value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="stack" style={{ '--g': '6px' }}><span className="small muted">Send {first} again next time?</span><Chips options={['Yes, send again', 'Don’t send again']} value={again} onChange={setAgain} /></div>
            <div className="row wrap" style={{ '--g': '8px' }}><label className="btn line sm"><Camera size={16} />{rphoto ? `${rphoto} photo${rphoto > 1 ? 's' : ''} added` : 'Add a photo'}<input type="file" accept="image/*" hidden onChange={() => setRphoto(rphoto + 1)} /></label></div>
            <label className="ck"><input id="rate-public" type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /><span>WashCarts may show my review and photo on its website.</span></label>
            <Btn onClick={sendRating}>{tip ? `Send rating and $${tip} tip` : 'Send rating'}</Btn></div></>}</>}
      <div className="b bot">{paid ? 'Your car, address and washes are saved on your profile. Want the same wash again?' : 'We’re charging your card now. Your receipt shows here in a moment.'}</div>
      <div className="row wrap dc-next wide" style={{ '--g': '8px' }}>{paid && <button type="button" className="chip" onClick={openAgain}><RotateCcw size={15} />{sameWasher ? `Send ${first} again` : 'Book this again'}</button>}<A to="account" className="chip"><User size={15} />See my profile</A>{paid && <button type="button" className="chip" onClick={() => setSheet('issue')}><AlertTriangle size={15} />Something’s wrong</button>}</div>
    </div> })()
  return <Page w="1040px" back="washes" title={over ? t('Your wash') : (w && live ? first + ' ' : '') + t(h)} sub={r.hold ? 'Paused. Our team is calling you.' : over ? undefined : sub}>
    {/* S-26.6: without a connection the page stays readable and every action waits */}
    <NetGuard id="net-line"><div className="split">
      <div className="stack">
        <TermsGate />
{!over && r.status !== 'cancelled' && <CardExpired onUpdate={() => setSheet('newcard')} />}
{/* S-11.4 */}{r.status === 'washing' && r.unlockAsked && !r.insideDone && <div className="banner warn" id="unlock-ask" role="status"><Car size={18} /><span><b>{first || 'Your washer'} is ready for the inside.</b> Please unlock your car now.</span></div>}
{r.unlockAsked && r.insideDone && ['washing', 'done'].includes(r.status) && <div className="banner" id="lock-told" role="status"><Car size={18} /><span><b>The inside is done.</b> You can lock your car again.</span></div>}
        {/* S-15.8 */}{r.carNoShow && <div className="banner warn" id="car-noshow"><Car size={18} /><span className="grow">We couldn’t find your car, so this visit was closed. Nothing was charged.</span><Btn kind="sm" to="book">Pick a new time</Btn></div>}
        {r.stoppedMid && <div className="banner stopnote"><Clock size={18} /><span>You stopped this wash after it started. You only pay for the part that was done. Our team reviews it and emails you the final amount.</span></div>}
        {i >= 0 && !over && <><Tracker status={r.status} onPick={r.hold ? null : jump} t={t} />{!r.hold && <span className="tk-hint">Prototype: tap a step to see that screen</span>}</>}
        {/* M-32.1: the map and an arrival time while the washer is on the way; gone once they arrive */}
        {r.status === 'enroute' && !r.hold && w && <div className="card stack etacard" style={{ '--g': '10px' }}><div className="row between top"><span><span className="eyebrow">On the way</span><b className="h3" style={{ display: 'block' }}>{first} is about {r.eta || 10} minutes away</b></span><Badge tone="info">Arrives around {new Date(Date.now() + (r.eta || 10) * 60000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</Badge></div>
          <MapArt route /><span className="muted xs">The map closes when {first} arrives. Sample map: the prototype has no live position.</span></div>}
        {/* S-15.5 */}
        {lateMin > (s.setup.lateMin || 15) && r.status !== 'cancelled' && <div className="banner ok latenote"><Gift size={18} /><span>{['matched', 'enroute'].includes(r.status) ? <><b>{first || 'Your washer'} is running more than {s.setup.lateMin || 15} minutes late.</b> We texted you the new arrival time.</> : <b>Sorry, {first || 'your washer'} arrived {lateMin} minutes late.</b>} ${lateAmt} credit added. It comes off your next wash automatically.</span></div>}
        {/* S-15.7 */}
        {r.rain && ['matching', 'matched', 'enroute', 'arrived'].includes(r.status) && !r.hold && <div className="card stack tint-sky raincard" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><CloudRain size={20} /><span className="grow"><b style={{ display: 'block' }}>Rain is expected at your wash time</b><span className="small">You can move this wash to another time for free.{w ? ` We tell ${first} as well.` : ''}</span></span></span>
          <div className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm" onClick={() => setSheet('rain')}>Reschedule for free</Btn><Btn kind="sm ghost" onClick={() => req(r.id, { rain: false }, 'You kept the time despite the rain')}>Keep my time</Btn></div></div>}
        {r.rainMoved && !r.rain && ['matching', 'matched', 'enroute', 'arrived'].includes(r.status) && <div className="banner ok rainmoved"><CloudRain size={18} /><span>Moved for rain to {r.when}. No fee.{w ? ` You and ${first} were both told by email.` : ''}</span></div>}
        {/* W-11.5, W-11.6, W-11.7: the washer reported a problem on site; the team calls the customer */}
        {typeof r.hold === 'string' && <div className="card stack" style={{ '--g': '10px', boxShadow: 'inset 0 0 0 2px var(--warn)' }}><span className="row top" style={{ '--g': '10px' }}><PhoneCall size={20} /><b>{r.hold === 'Car not found' ? `${first} can’t find your car` : r.hold === 'Parked on the street' ? 'Your car is parked on the street' : 'This wash is paused'}</b></span>
          <span className="small">{r.hold === 'Car not found' ? `${first} is at the address and is waiting. Our team is calling you at ${r.phone} now.` : r.hold === 'Parked on the street' ? 'We can’t wash on a public street. Please move the car to a private spot, like a driveway or a lot that allows it, or pick a new time. Our team is calling you now.' : `${r.hold}. Our team is calling you at ${r.phone} now.`}</span>
          <div className="row wrap">{r.hold === 'Parked on the street' && <Btn kind="sm" onClick={() => { req(r.id, { hold: false }, 'Customer moved the car to a private spot'); toast('Thanks. Your washer can start.') }}>I moved the car</Btn>}{r.hold === 'Car not found' && <Btn kind="sm" onClick={() => { req(r.id, { hold: false }, 'Customer told the washer where the car is'); toast('Thanks. We told your washer.') }}>The car is there now</Btn>}<Btn kind="sm line" to="help">Contact us</Btn></div></div>}
        {r.hold && typeof r.hold !== 'string' && <div className="card stack" style={{ '--g': '10px', boxShadow: 'inset 0 0 0 2px var(--bad)' }}><span className="row top" style={{ '--g': '10px', color: 'var(--bad)' }}><PhoneCall size={20} /><b>We’ve paused this wash</b></span><span className="small">You said: {r.holdWhy}. Our team calls you at {r.phone} within 2 minutes. {first} won’t start, and we’ve asked them to wait without contacting you.</span>
          <div className="tl">{['Case opened', 'Our team calls you', 'Sorted'].map((l, k) => <div key={l} className={k < (r.caseStep || 1) ? 'on' : k === (r.caseStep || 1) ? 'now' : ''}><span /><span>{l}</span><span className="muted xs">{k === 0 ? 'Just now' : ''}</span></div>)}</div>
          <div className="row wrap"><Btn kind="sm" onClick={() => { setWhy(r.holdWhy); swapNow(r.holdWhy) }}>Send a different washer</Btn><Btn kind="sm line" onClick={() => setSheet('cancel')}>Cancel for free</Btn><Btn kind="sm ghost" onClick={() => { req(r.id, { hold: false, caseStep: 3 }, 'You said it’s sorted and shared your PIN'); toast('Okay. Share your PIN with them.') }}>It’s sorted, I’ll share my PIN</Btn></div></div>}
        {pin && <div className={'card stack' + (r.hold ? '' : r.status === 'arrived' ? ' tint-mint pinlive' : ' tint-sky')} style={{ '--g': '10px' }}><div className="row between top"><span><span className="eyebrow">{r.status === 'arrived' ? `${who} is here: share this PIN` : 'Your start PIN'}</span><span className="small" style={{ display: 'block' }}>{r.status === 'arrived' ? `Check it’s the person in the photo, then tell them these 4 digits. They can’t open your car without them.` : `Your car gets opened for the inside, so ${first || 'your washer'} asks for this when they arrive. Share it only with them.`}</span></span></div>
          <div className="pinrow" aria-label={'Start PIN ' + r.pin.split('').join(' ')}>{r.pin.split('').map((c, k) => <span key={k}>{c}</span>)}</div>
          <span className="muted xs" id="pin-email">Also in your confirmation email. We never text it.</span>
          {/* S-11.12: the key consent wording waits for the lawyer and the insurer */}{(r.keyConsent || r.access === 'key') && <span className="small" id="key-consent">You agreed that {first || 'your washer'} may take the key to open the car, with a photo when it is picked up and when it is returned.{r.keyConsent && r.keyConsent.where ? ` Key: ${r.keyConsent.where}.` : ''} <Badge tone="warn">Draft wording, pending legal review</Badge>{r.keyConsent && before && <> <button type="button" className="lnk small" id="key-withdraw" onClick={() => { req(r.id, { keyConsent: false }, 'Customer withdrew the key consent: no key handover'); toast('Withdrawn. Your washer won’t take a key.') }}>Withdraw</button></>}</span>}
          {!r.keyConsent && r.access !== 'key' && before && !r.hold && <button type="button" className="lnk small" id="key-leave" style={{ alignSelf: 'start' }} onClick={() => { setKc(false); setKw(''); setSheet('key') }}>Won’t be at the car? Leave the key instead</button>}
          {!r.hold && r.status === 'arrived' && <span className="muted xs">Something feels wrong? Don’t share it. Tap Report a problem below.</span>}</div>}
        {r.status === 'payfail' && <div className="card stack" style={{ '--g': '10px', boxShadow: 'inset 0 0 0 2px var(--bad)' }}><span className="row top" style={{ '--g': '10px', color: 'var(--bad)' }}><CreditCard size={20} /><b>{s.me.card} was declined for {priceOf(r)}</b></span><span className="small">Your wash is done and {first || 'your washer'} has been paid. Add another card to finish paying. Nothing else changes.</span><Btn icon={CreditCard} onClick={() => setSheet('card')}>Update card and pay {priceOf(r)}</Btn></div>}
        {r.extra && r.extra.status === 'asked' && r.extra.k && r.extra.k !== 'dirty' && (() => { const cat = EXTRAS.find((c) => c.k === r.extra.k) || {}, opens = cat.inside && !/interior|window/i.test(r.addon || '')
          return <div className="card stack tint-sky" style={{ '--g': '10px' }}><span className="eyebrow">Before {first || 'your washer'} starts</span><b>{first || 'Your washer'} suggests: {r.extra.label}{r.extra.amount ? ` · +$${r.extra.amount}` : ''}</b>
            <span className="small">{cat.sub}.{r.extra.note ? ` “${r.extra.note}”` : ''}</span>
            <div className="grid" style={{ '--min': '110px', '--g': '8px' }}>{Array.from({ length: Math.max(1, r.extra.photos || 1) }).map((_, n) => <Photo key={n} label="Sent by washer" full />)}</div>
            {opens && <><span className="eyebrow">The inside means the car gets opened</span><Chips options={['Yes, I can unlock it remotely', 'I’ll open the car (PIN required)']} value={xAccess} onChange={setXAccess} />
              <label className="ck"><input id="x-valuables" type="checkbox" checked={xVal} onChange={(e) => setXVal(e.target.checked)} /><span>I’ll remove valuables and personal items before the wash.</span></label></>}
            <div className="row wrap"><Btn disabled={opens && (!xAccess || !xVal)} onClick={() => { req(r.id, (x) => acceptExtra(x, { access: /remote/i.test(xAccess) ? 'remote' : 'in person' }), `You added ${r.extra.label}: +$${r.extra.amount}`); toast(`Added. Your new total is $${r.price + r.extra.amount}.`) }}>Yes, add ${r.extra.amount}</Btn>
              <Btn kind="line" onClick={() => { req(r.id, (x) => ({ extra: { ...x.extra, status: 'declined', at: Date.now() } }), `You said no to ${r.extra.label}`); toast('Okay. The wash goes ahead as booked.') }}>No thanks</Btn></div>
            <span className="muted xs">Nothing is added without your yes. If you say no, the wash goes ahead at {priceOf(r)}.</span></div> })()}
        {r.extra && r.extra.status === 'asked' && (!r.extra.k || r.extra.k === 'dirty') && <div className="card stack tint-sky" style={{ '--g': '10px' }}><span className="eyebrow">Before {first || 'your washer'} starts</span><b>Your car needs more than a Quick Exterior Wash</b><span className="small">{first || 'Your washer'} sent us these photos. It’s dirtier than described, closer to a detail. They’ll do their best either way. Want a more thorough wash for +${r.extra.amount}?</span>
          <div className="grid" style={{ '--min': '110px', '--g': '8px' }}><Photo label="Sent by washer" full /><Photo label="Sent by washer" full /></div>
          <div className="row wrap"><Btn onClick={() => { req(r.id, (x) => acceptExtra(x), `You added a more thorough wash: +$${r.extra.amount}`); toast(`Added. Your new total is $${r.price + r.extra.amount}.`) }}>Yes, add ${r.extra.amount}</Btn><Btn kind="line" onClick={() => { req(r.id, (x) => ({ extra: { ...x.extra, status: 'declined', at: Date.now() } }), 'You kept the original price: a clean-enough wash'); toast('Okay. Same price, a clean-enough wash.') }}>No, clean enough is fine</Btn></div>
          <span className="muted xs">Nothing is added without your yes. If you say no, the wash goes ahead at {priceOf(r)}.</span></div>}
        {r.extra && r.extra.status === 'declined' && (!r.extra.k || r.extra.k === 'dirty') && <div className="banner"><Check size={18} />You kept the original price. {first || 'Your washer'} does a clean-enough wash; the result may not be like new.</div>}
        {r.extra && r.extra.status === 'declined' && r.extra.k && r.extra.k !== 'dirty' && <div className="banner"><Check size={18} />You said no to {r.extra.label}. The wash goes ahead as booked.</div>}
        {r.rewashOf && <div className="banner ok"><RotateCcw size={18} />Free re-wash of {r.rewashOf}. Nothing is charged.</div>}
        {isFlex(r) && w && before && <div className="banner flexnote"><Clock size={18} /><span>Flexible booking: {first} comes {flexWin(r)}. We emailed you the time.</span></div>}
        {r.pickup && !over && <Phase2 block><PickupCard r={r} /></Phase2>}
        {(s.issues || []).filter((x) => x.req === r.id && x.kind !== 'Late washer' && !/^Low rating|^Washer didn|^Wash stopped|^Card expired/.test(x.kind)).map((x) => <div key={x.id} className={'banner' + (x.status === 'Open' ? ' warn' : '')}><AlertTriangle size={18} /><span>You reported: {x.kind}. {x.status === 'Open' ? 'We’re looking at the before and after photos and will text you.' : x.status + '.'}{x.rewash && <> <A to={'wash-' + x.rewash} className="lnk">See the re-wash</A></>}</span></div>)}
        {r.status === 'matching' && !r.hold && (() => { const sec = Math.floor((Date.now() - (r.since || t0)) / 1000), late = !r.wasOut && !r.night && sec > 900, near = r.address ? r.address.split(',').pop().trim() : 'you'
          return <div className="card stack searching" style={{ '--g': '12px' }} role="status" aria-live="polite"><div className="row" style={{ '--g': '14px' }}><span className="radar" aria-hidden="true"><i /><i /><Search size={20} /></span><span className="grow"><b className="h3" style={{ display: 'block' }}>{late ? 'Still searching' : 'Searching for a washer'}</b><span className="live"><span className="livedot" />Matching</span></span></div>
            <span className="small muted">{/* S-4.8: a request sent at night is matched by the morning */}{r.night ? `It’s late, so we’ll confirm your washer by ${r.dueBy || '8 AM'}. You can still cancel for free.` : late ? 'It’s taking longer than usual. Our team is on it and texts you as soon as someone accepts. You can still cancel for free.' : r.wasOut ? `Our team is finding a washer near ${near} and texts you when someone accepts.` : care ? 'We’re finding a washer with the right kit for your car. Our team is on it and texts you as soon as one accepts.' : `We’re matching you with a washer near ${near} within 15 minutes. We’ll let you know as soon as one accepts.`}</span></div> })()}
        {/* A15: the washer dropped the job. S-15.6: the washer didn't come */}
        {r.status === 'matching' && (r.droppedBy || r.noShow) && !r.noOne && <div className="banner dropnote" role="status"><RefreshCw size={18} /><span>{r.noShow ? `${lostName} can’t make it. We’re finding another washer for the same time.` : 'Your washer can’t make it. We’re finding another one; your time and price stay the same.'}</span></div>}
        {r.status === 'matching' && r.noOne && <div className="card stack tint-pink noonecard" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><CalendarPlus size={20} /><span className="grow"><b style={{ display: 'block' }}>Nobody is free at that time</b><span className="small">Pick a new time: we added a ${lateAmt} credit. Nothing was charged.</span></span></span>
          <Chips options={SLOTS} value="" onChange={newTime} /><div><Btn kind="sm ghost" onClick={() => setSheet('cancel')}>Cancel for free</Btn></div></div>}
        {/* S-10.4: the team proposed a new time */}{r.status === 'matching' && r.newTime && !r.noOne && <div className="card stack tint-pink" id="new-time" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><CalendarPlus size={20} /><span className="grow"><b style={{ display: 'block' }}>We couldn’t find a washer for your time</b><span className="small">Pick a new time.{r.founderOut ? ` We added a $${r.creditGiven || lateAmt} credit to your profile.` : ''} Nothing was charged.</span></span></span>
<Chips options={SLOTS} value="" onChange={newTime} /><div><Btn kind="sm ghost" onClick={() => setSheet('cancel')}>Cancel for free</Btn></div></div>}
{r.status === 'matching' && r.swapped && <div className="banner"><RefreshCw size={18} /><span>Finding you a different washer. We won’t send {shortName(washerOf(s, (r.excluded || []).slice(-1)[0])?.name || '')} again for this wash.</span></div>}
        {w && !over && <div className="card stack washercard" style={{ '--g': '12px' }}><span className="eyebrow">Your washer</span><div className="row"><Face id={w.id} size={64} /><span className="grow"><b className="h3" style={{ display: 'block' }}>{who}</b><span className="muted small"><Star size={13} fill="currentColor" style={{ verticalAlign: '-1px', marginRight: 3 }} />{w.rating || 'New'} · {w.jobs} washes · background checked</span></span>
          {live && <><button className="btn icon ghost" aria-label="Text your washer" onClick={() => setSheet('wmsg')}><MessageSquare size={19} /></button><button className="btn icon ghost" aria-label="Call your washer" onClick={() => setSheet('wcall')}><Phone size={19} /></button></>}</div>
          {['matched', 'enroute'].includes(r.status) && !r.hold && (r.swaps || 0) < 3 && <button className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => setSheet('swap')}><RefreshCw size={15} />Request a different washer</button>}
          {['arrived', 'washing'].includes(r.status) && !r.hold && <button className="btn sm line danger-t" style={{ alignSelf: 'start' }} onClick={() => setSheet('stop')}><ShieldAlert size={15} />Report a problem</button>}</div>}
        {before && w && (r.plate ? null : <form className="card stack" style={{ '--g': '8px' }} onSubmit={(e) => { e.preventDefault(); if (plate.trim()) { req(r.id, { plate: plate.trim().toUpperCase() }, 'License plate added'); toast(`${first} can see your plate now`) } }}><b>Add your license plate</b><span className="muted small">So {who} finds the right car in the lot.</span><div className="row"><Input id="ws-plate" autoCapitalize="characters" autoComplete="off" placeholder="8ABC123" value={plate} onChange={(e) => setPlate(e.target.value)} /><button className="btn sm" disabled={!plate.trim()}>Save</button></div></form>)}
        {r.proposed && <div className="banner warn"><Clock size={18} /><span className="grow"><b>Waiting for {first}.</b> You asked to move it to {r.proposed}. Your wash stays at {r.when} until they confirm.<span className="row wrap" style={{ marginTop: 8, '--g': '8px' }}><button className="btn sm line" onClick={() => req(r.id, { proposed: null }, 'You withdrew the new time')}>Withdraw</button><button className="btn sm ghost" onClick={() => { req(r.id, { when: r.proposed, proposed: null }, `${first} confirmed ${r.proposed}`); toast('Time confirmed') }}>Sample: {first} accepts</button><button className="btn sm ghost" onClick={() => req(r.id, { declined: r.proposed, proposed: null }, `${first} can’t make ${r.proposed}`)}>Sample: {first} can’t</button></span></span></div>}
        {/* M-15.3 (more than 3 hours ahead) and M-15.4 (inside 3 hours): the washer can't make the new time */}
        {r.declined && !r.proposed && w && before && <div className="card stack declcard" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><Clock size={20} /><span className="grow"><b style={{ display: 'block' }}>{first} can’t make {r.declined}</b><span className="small">Your wash stays at {r.when} unless you choose otherwise. Whatever you pick, there is no fee.</span></span></span>
          <div className="row wrap" style={{ '--g': '8px' }}>{near3(r) ? <Btn kind="sm" onClick={() => req(r.id, { declined: null }, 'You kept your time')}>Keep my time</Btn>
            : <><Btn kind="sm" onClick={() => req(r.id, { declined: null }, `You kept ${first} at ${r.when}`)}>Keep {first} at the old time</Btn><Btn kind="sm line" onClick={rematch}>Find another washer for the new time</Btn></>}<Btn kind="sm ghost" onClick={() => setSheet('cancel')}>Cancel for free</Btn></div></div>}
        {!over && r.before > 0 && (() => { const bp = picsOf(r, 'before'), ap = picsOf(r, 'after'), bs = sidesOf(r, 'before'), as = sidesOf(r, 'after'), nb = bs.length + bp.length, na = as.length + ap.length, pairs = as.length > 0
          /* M-13.6: after 90 days the photos are no longer shown; the receipt and history stay */
          if (photosExpired(s, r)) return <Section title="Photos"><div className="card flat photo-expired"><span className="small">Photo access for this service has expired. Your service history and receipt remain available. <A to="help" className="lnk">Contact Support</A> if you have an issue or a data access request.</span></div></Section>
          return <Section title="Photos" sub="Taken by your washer before they start and when they finish.">
            <div className="phgroup" id="ph-sides"><span className="row between"><b>{pairs ? 'Before and after, side by side' : 'Before'}</b><span className="muted small">{pairs ? `${nb} before · ${na} after` : `${nb} photo${nb === 1 ? '' : 's'}`}{bp.length ? ` · ${bp.length} existing damage noted` : ''}</span></span>
              <div className={pairs ? 'dc-photos' : 'grid'} style={{ '--min': '130px', '--g': '8px' }}>{sidesShown(r).map(([k, l]) => <React.Fragment key={k}><Photo label={'Before · ' + l} full={bs.includes(k)} />{pairs && <Photo label={'After · ' + l} full={as.includes(k)} clean />}</React.Fragment>)}{bp.map((x) => <Photo key={x.id} full dmg label={`${x.what} · ${x.where}`} />)}</div>
              {bp.length > 0 && <span className="muted xs">{who} photographed damage that was already on your car before the wash{bp.some((x) => x.note) ? ': ' + bp.filter((x) => x.note).map((x) => `${x.where.toLowerCase()}, ${x.note}`).join('; ') : ''}.</span>}</div>
            {ap.length > 0 && <div className="phgroup"><span className="row between"><b>More after photos</b><span className="muted small">{ap.length} photo{ap.length === 1 ? '' : 's'}</span></span>
              <div className="grid" style={{ '--min': '130px', '--g': '8px' }}>{ap.map((x) => <Photo key={x.id} full clean label={x.where} />)}</div></div>}
          </Section> })()}
        {over && doneChat}
      </div>
      <aside className="stack">
        <div className="card stack washsum" style={{ '--g': '10px' }}><span className="eyebrow">Your wash</span><div className="row between top"><span><b className="h2" style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="row wrap" style={{ '--g': '6px' }}>{addsOf(r).map((a) => <Badge key={a} tone="mint">+ {a}</Badge>)}{careOf(r) && <Badge tone="warn">{careOf(r).label}</Badge>}</span></span><span className="stack" style={{ '--g': '0', alignItems: 'flex-end' }}><span className="big" style={{ fontSize: '1.6rem' }}>{priceOf(r)}</span>{(r.tip || 0) + (r.pretip || 0) > 0 && <span className="small muted">+${(r.tip || 0) + (r.pretip || 0)} tip</span>}</span></div>
          <KV rows={[['When', isFlex(r) && w && !over ? `${r.when} · ${first} comes ${flexWin(r)}` : r.when], ['Car', `${r.car} · ${r.size}${r.plate ? ' · ' + r.plate : ''}`], ['Where', r.address], ['Parked', r.parked], ['Note', r.note], ['Payment', r.status === 'paid' ? `${s.me.card}, charged after the wash` : r.status === 'payfail' ? `${s.me.card}, declined` : r.status === 'out' || r.status === 'quote' ? 'Nothing added yet' : `${s.me.card}, charged after the wash`], /* M-5.11: the company name on the receipt */ ['Billed to', r.company], ['Tip', r.tip || r.pretip ? '$' + ((r.tip || 0) + (r.pretip || 0)) + (r.pretip ? ' (added when you booked)' : '') : ''], ['Cancelled', r.status !== 'cancelled' ? '' : r.stoppedMid ? 'Stopped after it started. You only pay for the part that was done' : 'Not charged']]} /><span className="muted xs">Request {r.id}</span>
          {addonsOn(s) && ['matched', 'enroute', 'arrived'].includes(r.status) && !r.hold && !extraPending(r) && extrasFor(r, true).length > 0 && <button className="btn sm line" style={{ alignSelf: 'start' }} onClick={() => setSheet('addsvc')}><Plus size={15} />Add a service</button>}</div>
        {['matching', 'matched'].includes(r.status) && <div className="stack" style={{ '--g': '8px' }}><Btn kind="line" onClick={() => setSheet('time')}>Change the time</Btn><Btn kind="danger" onClick={() => setSheet('cancel')}>{r.status === 'matching' ? 'Cancel wash request' : 'Cancel this wash'}</Btn></div>}
        {/* M-15.2: free to cancel any time before the wash starts; once it has started the customer can stop it */}
        {['enroute', 'arrived'].includes(r.status) && <Btn kind="danger" onClick={() => setSheet('cancel')}>Cancel this wash</Btn>}
        {r.status === 'washing' && !r.hold && <Btn kind="danger" onClick={() => setSheet('stopwash')}>Stop the wash</Btn>}
        <details className="card flat activity"><summary><History size={16} />Activity<span className="muted small">{r.log.length} updates</span><ChevronDown size={16} className="chev" /></summary><div className="tl">{[...r.log].reverse().map(([l, t], k) => <div key={k} className={k === 0 ? 'now' : 'on'}><span /><span>{logText(l)}</span><span className="muted xs">{t}</span></div>)}</div></details>
        {over && i >= 0 && <div className="stack dc-steps" style={{ '--g': '6px' }}><Tracker status={r.status} onPick={r.hold ? null : jump} t={t} /><span className="tk-hint">Prototype: tap a step to see that screen</span></div>}
        {['matched', 'enroute'].includes(r.status) && !r.hold && !lateMin && <button className="btn sm ghost" onClick={() => markLate(20)}>Sample: the washer is 20 minutes late</button>}
        {['matched', 'enroute'].includes(r.status) && !r.hold && <button className="btn sm ghost" onClick={noShow}>Sample: the washer doesn’t come</button>}
        {r.status === 'matching' && (r.noShow || r.droppedBy) && !r.noOne && <button className="btn sm ghost" onClick={noOne}>Sample: nobody is free at that time</button>}
        {r.status === 'matched' && !r.hold && r.startAt && <button className="btn sm ghost" onClick={() => req(r.id, { startAt: Date.now() + (near3(r) ? 26 : 2) * 36e5 })}>{near3(r) ? 'Sample: more than 3 hours to go' : 'Sample: less than 3 hours to go'}</button>}
        {['matching', 'matched', 'enroute', 'arrived'].includes(r.status) && !r.hold && !r.rain && <button className="btn sm ghost" onClick={() => req(r.id, { rain: true, rainMoved: false }, 'Rain expected at the wash time: customer and washer told')}>Sample: rain is expected</button>}
        {r.status === 'out' && <button className="btn sm ghost" onClick={() => req(r.id, { status: 'matching', since: Date.now(), wasOut: true, price: typeof r.price === 'string' ? Number(r.price.replace(/\D/g, '')) || 70 : r.price }, `Price confirmed by text: ${String(r.price).replace('about ', '')}`)}>Sample: the team confirms the price</button>}
      </aside>
    </div></NetGuard>
    <Sheet net open={sheet === 'cancel'} onClose={close} title={r.status === 'matching' ? 'Cancel your wash request?' : 'Cancel this wash?'}><p>{SERVICES[r.service].name}, {r.when}.</p>
      <div className="card tint-sky stack" style={{ '--g': '8px' }}><b>You can change your time and still save your time and money!</b><span className="small">Move it to another day or time, or pick a different service, instead of cancelling.</span><Btn kind="line" icon={CalendarPlus} onClick={() => setSheet('time')}>Change date, time or service</Btn></div>
      {/* M-15.2 (K57, Customer Terms §5): cancelling before the wash starts is free, at any time */}
      <div className="banner ok"><Check size={18} />Cancelling before the wash starts is free. Nothing is charged.</div>
      {w && ['enroute', 'arrived'].includes(r.status) && <div className="banner warn"><Clock size={18} />{r.status === 'arrived' ? `${first} is already here. We’ll let them know.` : `${first} is already on the way. We’ll let them know.`}</div>}
      <Btn kind="danger" onClick={() => { req(r.id, { status: 'cancelled', hold: false, cancelNote: 'Cancelled by you, not charged' }, r.status === 'matching' ? 'Request cancelled by customer, not charged' : 'Cancelled by customer, not charged'); close(); toast(r.status === 'matching' ? 'Request cancelled. Nothing was charged.' : 'Wash cancelled. Nothing was charged.'); go('washes') }}>{r.status === 'matching' ? 'Cancel the request' : 'Cancel the wash'}</Btn></Sheet>
    <Sheet net open={sheet === 'stopwash'} onClose={close} title="Stop the wash?"><p>{SERVICES[r.service].name}, {r.when}.</p>
      <div className="banner"><Clock size={18} /><span>You only pay for the part that was done. Our team reviews it and emails you the final amount.</span></div>
      <Btn kind="danger" onClick={stopWash}>Stop the wash</Btn><Btn kind="ghost" onClick={close}>Keep washing</Btn></Sheet>
    <Sheet net open={sheet === 'email'} onClose={close} title="Personal info"><PersonalForm key={sheet} me={s.me} onDone={(v) => { set((p) => ({ me: { ...p.me, ...v } })); if (v.email) req(r.id, {}, 'Receipt emailed to ' + v.email); close(); toast(v.email ? 'Saved. Receipt emailed to ' + v.email : 'Saved') }} /></Sheet>
    <CardSheet open={sheet === 'newcard'} onClose={close} cta="Save card" onDone={(label) => { set((p) => ({ me: { ...p.me, card: label, cardExp: undefined } })); close(); toast(label + ' saved') }} />
    <Sheet net open={sheet === 'addsvc'} onClose={close} title="Add a service"><p className="muted small">Before the wash starts. {first || 'Your washer'} gets a text; your card is charged after the wash.</p>
      <div className="tray-list">{extrasFor(r, true).map((e) => <button key={e.k} type="button" className={'chip two' + (xK === e.k ? ' on' : '')} aria-pressed={xK === e.k} onClick={() => setXK(e.k)}><span className="grow">{e.label} · +${e.amount}<small>{e.sub}</small></span></button>)}</div>
      {(() => { const cat = EXTRAS.find((c) => c.k === xK), opens = cat && cat.inside && !/interior|window/i.test(r.addon || '')
        return <>{opens && <><span className="eyebrow">The inside means the car gets opened</span><Chips options={['Yes, I can unlock it remotely', 'I’ll open the car (PIN required)']} value={xAccess} onChange={setXAccess} />
          <label className="ck"><input id="add-valuables" type="checkbox" checked={xVal} onChange={(e) => setXVal(e.target.checked)} /><span>I’ll remove valuables and personal items before the wash.</span></label></>}
          <Btn kind="block" disabled={!cat || (opens && (!xAccess || !xVal))} onClick={() => { req(r.id, (x) => acceptExtra({ ...x, extra: { k: cat.k, label: cat.label, amount: cat.amount, by: 'customer' } }, { access: /remote/i.test(xAccess) ? 'remote' : 'in person' }), `You added ${cat.label}: +$${cat.amount}`); toast(`Added. Your new total is $${r.price + cat.amount}.`); setXK(''); close() }}>{cat ? `Add ${cat.label} · +$${cat.amount}` : 'Pick a service'}</Btn></> })()}
      <Btn kind="ghost" onClick={close}>Not now</Btn></Sheet>
    <Sheet net open={sheet === 'time'} onClose={close} title={near3(r) ? 'Ask for a new time' : 'Pick a new time'}>
      {pendWhen ? <><div className="banner warn"><AlertTriangle size={18} /><span>You had a ${save$} saving for {r.window || 'this time'}. Changing the time removes it: the new price is ${typeof r.price === 'number' ? r.price + save$ : r.price}. Choose a different time anyway?</span></div>
        <Btn onClick={() => { const { v, apply } = pendWhen; setPendWhen(null); req(r.id, (x) => ({ price: typeof x.price === 'number' ? x.price + save$ : x.price, slotSave: 0 }), `Saving of $${save$} removed by the time change`); apply(v) }}>Yes, change it (+${save$})</Btn><Btn kind="ghost" onClick={() => setPendWhen(null)}>Keep my time and saving</Btn></>
      : !(own || near3(r)) ? <><Chips options={['Tomorrow, 8–10 AM', 'Tomorrow, 2–4 PM', 'Friday, 2–4 PM', 'Saturday, 9–11 AM']} value={r.when} onChange={(v) => pickTime(v, (w) => { req(r.id, { when: w, proposed: null, declined: null }, 'Time changed to ' + w); close(); toast('Time updated') })} />
        <span className="muted small">{r.washerId ? `These times work for ${first}.` : 'Free to change any time before the wash starts.'}</span>
        <button className="btn line" onClick={() => setOwn(true)}><CalendarPlus size={18} />Suggest another time</button></>
      : <>{/* M-15.4: inside 3 hours the washer has to say yes; no fee either way */}{near3(r) && <div className="banner warn near3"><Clock size={18} /><span>Less than 3 hours to go. {first} has to confirm the new time; your current time stays until then. No fee.</span></div>}
        <span className="eyebrow">Day</span><input id="own-day" type="date" className="input" min={isoDay(0)} max={isoDay(30)} value={pday} onChange={(e) => setPday(e.target.value)} />
        <span className="eyebrow">Time</span><Chips options={WINS} value={pwin} onChange={setPwin} />
        {!near3(r) && <p className="muted small">{r.washerId ? `${first} confirms it, usually within an hour. Your current time stays until then. If they can’t make it, you can cancel for free.` : 'We change it right away.'}</p>}
        <Btn disabled={!pday || !pwin} onClick={() => pickTime(`${dayLabel(pday)}, ${pwin}`, propose)}>{r.washerId ? `Send to ${first}` : 'Change the time'}</Btn>{!near3(r) && <Btn kind="ghost" onClick={() => setOwn(false)}>Back to the suggested times</Btn>}</>}
    </Sheet>
    <Sheet net open={sheet === 'swap'} onClose={close} title="Request a different washer"><p className="muted small">We send someone else at the same time. It’s free, and {who} isn’t penalised. You can change the washer up to 3 times per wash ({3 - (r.swaps || 0)} left).</p>
      <Chips options={['The time doesn’t work for them', 'I had a bad experience before', 'I’d prefer someone else', 'Something else']} value={why} onChange={setWhy} />
      {r.status === 'enroute' && <div className="banner warn"><Clock size={18} />{first} is already on the way. We’ll let them know.</div>}
      <Btn disabled={!why} onClick={swap}>Find a different washer</Btn><Btn kind="ghost" onClick={close}>Keep {who}</Btn></Sheet>
    <Sheet net open={sheet === 'stop'} onClose={close} title="Report a problem"><p className="muted small">{r.status === 'washing' ? `We ask ${first} to stop and a person on our team calls you within 2 minutes.` : `${first} won’t start the wash. ${needsPin(r) && !r.pinOk ? 'Keep your PIN to yourself. ' : ''}A person on our team calls you within 2 minutes.`}</p>
      {why === WHY[2] && <a className="btn danger" href="tel:911"><Phone size={18} />In danger? Call 911</a>}
      <div className="tray-list">{WHY.map((x) => <button key={x} type="button" className={'chip' + (why === x ? ' on' : '')} aria-pressed={why === x} onClick={() => setWhy(x)}>{x}</button>)}</div>
      <textarea id="stop-note" className="input" rows={2} placeholder="Anything we should know? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      <label className="btn line sm" style={{ alignSelf: 'start' }}><Camera size={16} />{shot ? `${shot} photo${shot > 1 ? 's' : ''} added` : 'Add a photo'}<input type="file" accept="image/*" capture="environment" hidden onChange={() => setShot(shot + 1)} /></label>
      <Btn kind="danger" disabled={!why} onClick={stop}>{r.status === 'washing' ? 'Stop the wash and call me' : 'Don’t start, call me'}</Btn><Btn kind="ghost" onClick={close}>Go back</Btn></Sheet>
    <Sheet net open={sheet === 'wmsg'} onClose={close} title={'Message ' + (first || 'your washer')}><span className="muted small">Messages stay in the app and are kept on the record. You and {first || 'your washer'} never see each other’s number.</span>
<div className="wchat" id="cust-chat">{(r.chat || []).length ? r.chat.map(([who2, t], k) => <span key={k} className={'wmsg ' + (who2 === 'them' ? '' : who2 === 'sys' ? 'sys' : 'them')}>{who2 === 'me' && <small>{first || 'Your washer'}</small>}{who2 === 'sys' && <small>WashCarts</small>}{t}</span>) : <span className="muted small">No messages yet.</span>}</div>
<form className="row" onSubmit={(e) => { e.preventDefault(); const t = cm.trim(); if (!t) return; req(r.id, (x) => ({ chat: [...(x.chat || []), ['them', t]] }), 'Customer messaged the washer in the app'); setCm('') }}><Input id="cust-chat-text" placeholder={'Write to ' + (first || 'your washer')} value={cm} onChange={(e) => setCm(e.target.value)} /><button className="btn sm" disabled={!cm.trim()}>Send</button></form></Sheet>
<Sheet net open={sheet === 'wcall'} onClose={close} title={'Call ' + (first || 'your washer')}><p className="small">Calls go through a masked WashCarts number and are logged.</p><p className="muted small">You and {first || 'your washer'} never see each other’s number.</p>
<Btn icon={Phone} onClick={() => { req(r.id, {}, 'Customer called the washer through the masked number'); close(); toast('Sample: calling ' + (first || 'your washer') + ' through the masked WashCarts number') }}>Start the masked call</Btn><Btn kind="ghost" onClick={close}>Cancel</Btn></Sheet>
<Sheet net open={sheet === 'key'} onClose={close} title="Leave the key for your washer"><span><Badge tone="warn">Draft wording, pending legal review</Badge></span>
      <p className="small">If you won’t be at the car, you can leave the key for {first || 'your washer'}. They photograph the key when they pick it up and again when they put it back. Without your consent a washer never takes a key: the wash is then exterior only.</p>
      <Field label="Where will the key be?" hint="For example: with the front desk, or in the lockbox by the door"><Input id="kc-where" value={kw} onChange={(e) => setKw(e.target.value)} /></Field>
      <label className="ck"><input id="kc-agree" type="checkbox" checked={kc} onChange={(e) => setKc(e.target.checked)} /><span>I allow my washer to take the key to open my car for this wash and to return it to the same place.</span></label>
      <Btn kind="block" disabled={!kc || kw.trim().length < 3} onClick={() => { req(r.id, { keyConsent: { at: Date.now(), where: kw.trim() } }, `Customer allowed key handover for this wash (consent recorded): ${kw.trim()}`); close(); toast('Saved. Your washer sees your consent.') }}>Allow key handover</Btn><Btn kind="ghost" onClick={close}>Go back</Btn></Sheet>
    <CardSheet open={sheet === 'card'} onClose={close} cta={`Pay ${priceOf(r)}`} onDone={(label) => { set((p) => ({ me: { ...p.me, card: label } })); req(r.id, { status: 'paid', paidAt: Date.now() }, `Card updated, charged ${priceOf(r)}`); close(); toast('Paid. Thank you.') }} />
    <Sheet net open={sheet === 'rain'} onClose={close} title="Move it for the rain"><p className="muted small">Free: nothing is charged for moving a wash because of rain.{w ? ` ${first} gets a text with the new time.` : ''}</p>
      <Chips options={SLOTS} value={ix.slot} onChange={(v) => setIx({ ...ix, slot: v })} />
      <Btn disabled={!ix.slot} onClick={() => rainMove(ix.slot)}>{ix.slot ? `Move to ${ix.slot}` : 'Pick a time'}</Btn><Btn kind="ghost" onClick={close}>Keep my time</Btn></Sheet>
    <Sheet net open={sheet === 'issue'} onClose={close} title="Something’s wrong">
      {ix.done ? <>
        {ix.done.k === 'rewash' && <><div className="card row top"><span className="ic" style={{ background: 'var(--ok)', color: '#fff' }}><Check size={18} /></span><span><b style={{ display: 'block' }}>Free re-wash booked: {ix.done.when}</b><span className="small muted">Nothing is charged. We text you when a washer is matched.</span></span></div><Btn onClick={() => { const id = ix.done.id; close(); go('wash-' + id) }}>See the re-wash</Btn></>}
        {ix.done.k === 'credit' && <div className="card row top"><span className="ic" style={{ background: 'var(--ok)', color: '#fff' }}><Check size={18} /></span><span><b style={{ display: 'block' }}>$10 credit added</b><span className="small muted">It comes off your next wash automatically. <CreditValid s={s} /></span></span></div>}
        {ix.done.k === 'team' && <div className="card row top"><span className="ic" style={{ background: 'var(--ok)', color: '#fff' }}><Check size={18} /></span><span><b style={{ display: 'block' }}>Sent to our team</b><span className="small muted">{ix.done.kind === ISSUES[1] ? 'We opened a damage report. We look into it, work with the washer and insurers as needed, and responsibility is assessed under the law. A person on our team will follow up with you.' : ix.done.kind === ISSUES[2] ? 'Your answer about valuables and the timeline of this wash are attached. A person on our team will follow up with you by text.' : 'A person on our team looks at it and texts you back.'}</span></span></div>}
        <Btn kind={ix.done.k === 'rewash' ? 'ghost' : ''} onClick={close}>Done</Btn></>
      : <><p className="muted small">{lateRep ? 'It’s been more than 24 hours since this wash. You can still report it: our team reviews it and texts you.' : 'Tell us what happened. Reporting within 24 hours with a photo helps us sort it out fastest.'}</p>
        <Chips options={ISSUES} value={issue} onChange={(v) => { setIssue(v); setIx({ ...IX0, text: ix.text }) }} />
        {issue === ISSUES[0] && <><span className="eyebrow">Add a photo of the spot</span>
          <div className="grid" style={{ '--min': '110px', '--g': '8px' }}><Photo label={ix.photos ? 'The missed spot' : 'Add a photo'} full={ix.photos > 0} onAdd={() => setIx({ ...ix, photos: 1 })} onRemove={() => setIx({ ...ix, photos: 0, pick: '' })} /></div>
          <span className="muted xs">Sample: tap the tile to add a photo.</span></>}
        {issue === ISSUES[1] && <>{/* S-16.5: one wide photo and one close-up */}<span className="eyebrow">Add two photos</span><span className="small muted">One wide photo that shows where it is on the car, and one close-up of the damage.</span>
          <div className="grid" style={{ '--min': '110px', '--g': '8px' }}><Photo label={ix.wide ? 'Wide photo' : 'Add a wide photo'} full={ix.wide} dmg onAdd={() => setIx({ ...ix, wide: true })} onRemove={() => setIx({ ...ix, wide: false })} /><Photo label={ix.close ? 'Close-up' : 'Add a close-up'} full={ix.close} dmg onAdd={() => setIx({ ...ix, close: true })} onRemove={() => setIx({ ...ix, close: false })} /></div>
          <span className="muted xs">Sample: tap a tile to add a photo. This goes to a person on our team, who will follow up with you.</span></>}
        {issue === ISSUES[2] && <>{/* M-16.4 */}<span className="eyebrow">Did you remove valuables before the wash?</span><Chips options={['Yes, I removed them', 'No, some were left in the car', 'I’m not sure']} value={ix.val} onChange={(v) => setIx({ ...ix, val: v })} />
          <span className="muted xs">We attach your answer and the timeline of this wash ({r.log.length} updates) to your report.</span></>}
        {issue && <textarea id="issue-note" className="input" rows={3} placeholder={issue === ISSUES[2] ? 'What is missing?' : 'What happened? (optional)'} value={ix.text} onChange={(e) => setIx({ ...ix, text: e.target.value })} />}
        {issue === ISSUES[0] && !lateRep ? (ix.photos > 0 && <><b>How should we make it right?</b><span className="muted small">You choose, right now. No need to wait for our team.</span>
            <div className="row wrap" style={{ '--g': '8px' }}><button type="button" className={'btn' + (ix.pick === 'rewash' ? '' : ' line')} aria-pressed={ix.pick === 'rewash'} onClick={() => setIx({ ...ix, pick: 'rewash' })}>Free re-wash</button><button type="button" className="btn line" onClick={spotCredit}>$10 credit</button></div>
            {ix.pick === 'rewash' && <><span className="eyebrow">Pick a time for the re-wash</span><Chips options={SLOTS} value={ix.slot} onChange={(v) => setIx({ ...ix, slot: v })} /><Btn disabled={!ix.slot} onClick={spotRewash}>Confirm free re-wash</Btn></>}</>)
          : <Btn disabled={!issue || (issue === ISSUES[0] && !ix.photos) || (issue === ISSUES[2] && !ix.val)} onClick={sendIssue}>Send to the team</Btn>}</>}</Sheet>
  </Page>
}

/* M-18.5 (Phase 2): the shop picks the car up and brings it back */
const PICK_WIN = 'Sat, Dec 19, 8–9 AM', PICK_STEPS = ['Picked up', 'At the shop', 'On the way back']
const PickupInfo = ({ r }) => <div className="stack pickup" style={{ '--g': '6px' }}><span className="eyebrow row" style={{ '--g': '6px' }}><Truck size={15} />Pick-up and return</span>
  <KV rows={[['Pick-up', PICK_WIN], ['From', r.address], ['Back', 'The same day, by 6 PM'], ['Key', 'Hand the key to the driver. They show you the shop’s name and your request number first.']]} /><span className="muted small">The shop confirms by message.</span></div>
function PickupCard({ r }) { const { req } = useStore(), st = (r.pickup || {}).step || 0
  return <div className="card stack pickupcard" style={{ '--g': '10px' }}><PickupInfo r={r} />
    <div className="tl">{PICK_STEPS.map((l, k) => <div key={l} className={k < st ? 'on' : k === st ? 'now' : ''}><span /><span>{l}</span><span className="muted xs">{k < st ? 'Done' : ''}</span></div>)}</div>
    {st < PICK_STEPS.length && <button type="button" className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => req(r.id, (x) => ({ pickup: { ...x.pickup, step: st + 1 } }), 'Pick-up and return: ' + PICK_STEPS[st].toLowerCase())}>Sample: next pick-up step</button>}</div> }
export function Quote({ id }) {
  const { s, req, toast } = useStore()
  const r = s.requests.find((x) => x.id === id); if (!r) return <NotFound />
  const ready = r.status === 'quoted'
  const shop = r.service === 'shop'
  return <Page narrow back="washes" title={ready ? 'Your quote is ready' : 'We’re preparing your quote'} sub={ready ? 'Accept it and we book the day and time for you. Nothing is charged until the job is done.' : 'A person on our team is confirming the price and who can do it. We’ll text you, usually within a few hours.'}>
    <div className="card stack"><div className="row between"><b>{SERVICES[r.service].name}</b><Status r={r} /></div><KV rows={[['Estimate', priceOf(r)], ['Car', `${r.size} · ${r.car}`], ['When', r.when], ['Where', r.address]]} /></div>
    {ready ? <NetGuard id="net-line"><div className="stack" style={{ '--g': '10px' }}>{(shop ? [['Peninsula Detail Shop', 'Redwood City · drop off 9 AM, ready by 4 PM', 295], ['Campbell Auto Detail', 'We pick up the car and bring it back the same day', 310, true]] : [['Shine Mobile Detail', 'Fully equipped van · about 3 hours at your place', 179]]).map(([n, d, p, pick]) => <div key={n} className="card stack" style={{ '--g': '10px' }}><div className="row between top"><span><b style={{ display: 'block' }}>{n}</b><span className="muted small">{d}</span></span><span className="big" style={{ fontSize: '1.5rem' }}>${p}</span></div>
      {pick && <Phase2 block><PickupInfo r={r} /></Phase2>}
      <Btn onClick={() => { req(r.id, { status: 'matched', price: p, washerId: shop ? 'w5' : 'w4', ...(pick && !pilotOnly(s) ? { pickup: { win: PICK_WIN, step: 0 } } : {}) }, `Quote accepted: ${n}, $${p}`); toast('Booked'); go('wash-' + r.id) }}>Accept ${p}</Btn></div>)}
      <Btn kind="line" onClick={() => { req(r.id, { status: 'cancelled', cancelNote: 'Quote declined, not charged' }, 'Quote declined'); go('washes') }}>No thanks</Btn></div></NetGuard>
      : <button className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => req(r.id, { status: 'quoted' }, 'Quote texted to customer')}>Sample: the team sends the quote</button>}
  </Page>
}
export function Waitlist() {
  const [done, setDone] = useState(false), [phone, setPhone] = useState('')
  return <Page narrow back="home" title={done ? 'You’re on the list' : 'We’re not in your area yet'} sub={done ? 'We’ll text you once when we start washing near you. Reply STOP any time.' : 'We’re washing in Palo Alto, Menlo Park, Mountain View, Los Altos, Redwood City and San Mateo. Leave your number and we’ll text you when we reach you.'}>
    {!done ? <form className="stack" onSubmit={(e) => { e.preventDefault(); setDone(true) }}><Field label="ZIP code"><Input id="wl-zip" inputMode="numeric" autoComplete="postal-code" placeholder="95014" /></Field><Field label="Mobile number"><Input id="wl-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(408) 555-0144" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <NetGuard id="net-line"><button className="btn" disabled={phone.replace(/\D/g, '').length < 10}>Text me when you’re here</button></NetGuard></form> : <Btn to="home" kind="line">Back to home</Btn>}
  </Page>
}

/* open washes of this customer: upcoming or in progress */
const openWashes = (s) => s.requests.filter((r) => r.mine && !['paid', 'cancelled'].includes(r.status))
const whenPhrase = (w) => /^(Today|Tomorrow)/.test(w || '') ? w[0].toLowerCase() + w.slice(1) : 'on ' + w
/* M-2.8: a car or a place that an open wash uses cannot be removed */
const usedBy = (s, kind, x) => !x ? undefined : openWashes(s).find((r) => kind === 'car' ? (r.car === x.desc || (!!x.plate && x.plate !== '–' && r.plate === x.plate)) : r.address === x.address)
const RemoveOrWhy = ({ wash, what, onRemove }) => wash
  ? <p className="small muted inuse" role="note"><Lock size={15} /><span>Used by your wash {whenPhrase(wash.when)}. You can remove it after that wash.</span></p>
  : <button type="button" className="btn ghost danger-t" onClick={onRemove}>Remove this {what}</button>
/* ---- sections shared by #account (the single profile page, M-24.1) and #app-settings (signed-out entry and deep link) ---- */
function LookSections({ theme, setTheme }) { const { s, set, toast } = useStore()
  return <>
    <Section title="Appearance"><div className="card"><Seg options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} value={theme} onChange={setTheme} /><p className="muted xs" style={{ marginTop: 8 }}>{/* S-23.2 */}Your choice is saved on this device only. System follows your phone’s light or dark mode.</p>
      {/* M-23.5: large text, the same switch as the Prototype panel (flags.largeText) */}
      <Phase2 block><label className="row between small" id="lt-row" style={{ marginTop: 12 }}><span><b style={{ display: 'block' }}>Large text</b><span className="muted xs">Type is 30% larger on every screen. Lines wrap; no button is cut off.</span></span><Switch on={!!(s.flags && s.flags.largeText)} label="Large text" onChange={(v) => set((p) => ({ flags: { ...(p.flags || {}), largeText: v } }))} /></label></Phase2></div></Section>
    {/* S-23.4: Spanish is Phase 2 */}
    <Phase2 block><Section title="Language"><div className="card stack" style={{ '--g': '8px' }}><Seg options={[['en', 'English'], ['es', 'Español']]} value={s.lang === 'es' ? 'es' : 'en'} onChange={(v) => { set({ lang: v }); toast(v === 'es' ? 'Español. Sample: the home page, the booking chat and the wash status are translated.' : 'English.') }} />
      <p className="muted xs">Sample: Spanish covers the home page, the booking chat and the wash status so far. Texts come in the language you pick.</p></div></Section></Phase2>
  </> }
/* M-14.3 + K59: three texts (confirmed, complete, washer more than 15 minutes late); reminders and the rest go by email and show on the wash page */
function NotifSection({ onEmail }) { const { s, set, toast } = useStore()
  return <Section title="Notifications"><div className="card flat stack notifplain" style={{ '--g': '4px' }}><b>We text you when your booking is confirmed, when the wash is complete, and if your washer is more than 15 minutes late.</b><span className="small muted">Reminders, “on the way” and “arrived” come by email and show on your wash page. Message and data rates may apply.</span></div>
    {s.signedIn ? <>
      {!s.me.email && <div className="card row between wrap noemail" style={{ '--g': '8px' }}><span className="small">No email on file yet.</span><button type="button" className="btn sm line" onClick={onEmail}><Mail size={15} />Add an email to get reminders</button></div>}
      <div className="list">
        <Row icon={Clock} title="Reminders · by email" sub="A reminder before your wash. You can switch this off." right={<Switch on={s.me.remind !== false} label="Reminders" onChange={(v) => { set((p) => ({ me: { ...p.me, remind: v } })); toast(v ? 'Reminders are on.' : 'Reminders are off. Status messages still come.') }} />} />
        <Row icon={Star} title="Rating requests · by email" sub="One request, 24 hours after a wash. You can switch this off." right={<Switch on={s.me.rateAsk !== false} label="Rating requests" onChange={(v) => { set((p) => ({ me: { ...p.me, rateAsk: v } })); toast(v ? 'Rating requests are on.' : 'Rating requests are off.') }} />} />
        <Row icon={Bell} title="Status and security messages" sub="Booking confirmed, wash complete, a late washer, sign-in codes and safety messages. These can’t be switched off." right={<Badge>Always on</Badge>} /></div>
      <MarketingCard on={!!s.me.marketing} onChange={(v) => { set((p) => ({ me: { ...p.me, marketing: v } })); toast(v ? 'You’re in. Deals come by text.' : 'No more deals by text.') }} /></>
      : <div className="card row between"><span className="small">Sign in to choose your reminders and offers.</span><Btn kind="sm" to="signin">Sign in</Btn></div>}</Section> }
/* S-22.1: what the customer agreed to, with the version, date and time */
function Agreed() { const { s } = useStore(), at = s.me.termsAt || Date.parse('2026-12-14T18:02:00Z'), val = s.requests.filter((r) => r.mine && r.valuablesAt).map((r) => Date.parse(r.valuablesAt)).sort((a, b) => a - b).pop()
  return <div className="card stack agreed" style={{ '--g': '8px' }}><b>What you agreed to</b>
    <KV rows={[[`Customer Service Terms v${s.me.termsVer || TERMS_VER}`, 'Accepted ' + fmtStamp(at)], ['Text messages', 'Booking and service texts · agreed ' + fmtStamp(s.me.smsAt || at)], ['Marketing texts', s.me.marketing ? 'On' : 'Off'], ['Valuables notice', val ? 'Accepted ' + fmtStamp(val) : 'Not yet. It is asked when the car gets opened']]} />
    <span className="muted xs">We keep the version, the date and the time of each one.{s.me.termsAt ? '' : ' Sample dates.'}</span></div> }
/* M-22.6 (Phase 2): a review shown on the website can be taken off; it stays on the profile */
function WebReview() { const { s, req, toast } = useStore(), [ask, setAsk] = useState(null), [gone, setGone] = useState(false), pub = s.requests.filter((r) => r.mine && r.rating && r.publicOk)
  return <div className="card stack webreview" style={{ '--g': '8px' }}><b>Your review on our website</b>
    {pub.map((r) => <div key={r.id} className="row between top wrap" style={{ '--g': '8px' }}><span className="small grow"><Star size={12} fill="currentColor" style={{ verticalAlign: '-1px' }} /> {r.rating} of 5{r.review ? ` · “${r.review}”` : ''}<span className="muted xs" style={{ display: 'block' }}>{SERVICES[r.service].name}, {r.ago || r.when}</span></span><button type="button" className="btn sm line" onClick={() => setAsk(r.id)}>Remove from the website</button></div>)}
    {gone && <p className="small" role="status">Removed. It stays on your profile.</p>}
    {!pub.length && !gone && <p className="small muted">None of your reviews is shown on our website. You choose that each time you rate a wash.</p>}
    <Sheet net open={!!ask} onClose={() => setAsk(null)} title="Remove your review from the website?"><p className="small">It comes off the WashCarts website. Your rating and review stay on your profile.</p>
      <Btn kind="danger" onClick={() => { req(ask, { publicOk: false }, 'Review taken off the website at the customer’s request'); setAsk(null); setGone(true); toast('Removed. It stays on your profile.') }}>Remove from the website</Btn><Btn kind="ghost" onClick={() => setAsk(null)}>Keep it there</Btn></Sheet></div> }
function PrivacySection() { const { s, set, toast } = useStore()
  /* M-25.3: rejecting tracking leaves the site fully working */
  return <Section title="Privacy"><div className="card stack cookiecard" style={{ '--g': '8px' }}><b>Cookies and tracking</b><Seg options={[['accept', 'Allow analytics'], ['reject', 'Reject']]} value={s.cookies || ''} onChange={(v) => { set({ cookies: v }); toast(v === 'reject' ? 'Tracking is off. Everything still works.' : 'Analytics allowed.') }} />
      <p className="muted xs">{s.cookies === 'reject' ? 'Analytics and ad tracking are off. Booking, paying and your washes work exactly the same.' : 'Reject turns off analytics and ad tracking. The site works fully either way: only what is needed to sign in, book and pay is always used.'}</p></div>
    {s.signedIn && <Agreed />}
    {s.signedIn && <DataCopy />}
    {s.signedIn && <Phase2 block><WebReview /></Phase2>}</Section> }
function HelpLegal() { const { s } = useStore()
  return <><Section title="Help"><div className="list"><Row icon={LifeBuoy} title="Contact us" sub="Write to us or call. A person reads every message." to="help" />{/* S-1.6: a signed-in customer is not offered a way to become a washer here; the public footer keeps the link */}{!s.signedIn && <Row icon={Briefcase} title="Be a Washer" sub="Wash cars near you, on your own schedule." to="be-a-washer" />}</div></Section>
    <Section title="Legal"><div className="list"><Row icon={FileText} title="Terms of Service" to="terms" /><Row icon={ShieldCheck} title="Privacy Policy" to="privacy" /></div></Section></> }
function SignOutRows() { const { s, set } = useStore(), [sheet, setSheet] = useState(null), shut = () => { const was = sheet; setSheet(null); if (was === 'deleted') go('home') }
  if (!s.signedIn && sheet !== 'deleted') return null
  return <>{s.signedIn && <div className="list"><Row icon={LogOut} title="Sign out" onClick={() => { set({ signedIn: false }); go('home') }} /></div>}
    {s.signedIn && <div className="list"><Row icon={AlertTriangle} title="Delete my account" sub="Removes your profile. Payment records are kept as the law requires." onClick={() => setSheet('delete')} /></div>}
    <Sheet net open={sheet === 'delete' || sheet === 'deleted'} onClose={shut} title={sheet === 'deleted' ? 'Your account is deleted' : 'Delete your account?'}><DeleteAccount done={sheet === 'deleted'} onDone={() => setSheet('deleted')} onClose={shut} /></Sheet></> }

/* M-24.1: the single profile page, in the documented order: personal info, cars, places, payment, credits, notifications, language and theme, help, legal, sign out */
export function Account({ theme, setTheme }) {
  const { s, set, toast } = useStore(), [sheet, setSheet] = useState(null)
  if (!s.signedIn) return <Page narrow title="Account"><Empty icon={LogOut} title="You’re signed out"><Btn to="signin">Sign in</Btn></Empty></Page>
  const done = s.requests.filter((r) => r.mine && r.status === 'paid'), up = s.requests.filter((r) => r.mine && !['paid', 'cancelled'].includes(r.status))
  const expired = cardExpired(s), anyOut = s.me.places.some((p) => outOfArea(s, p.address))
  return <Page w="1160px" title={<><span className="muted">Hi!</span> Here’s your car care.</>} sub={`${s.me.name} · ${s.me.phone}`}>
    <TermsGate />
    <PayDue s={s} />
    <CardExpired onUpdate={() => setSheet('pay')} />
    <div className="cols2"><div className="stack">
    <div className="card stack personal" style={{ '--g': '4px' }}><span className="eyebrow">Personal info</span>
      <div className="list"><Row icon={User} title={s.me.name} sub={s.me.email || 'Add an email for receipts and reminders'} right={<button id="me-edit" className="btn sm line" onClick={() => setSheet('me')}>Edit</button>} />
        <Row icon={Smartphone} title={s.me.phone} sub="Mobile number. You sign in with it." /></div></div>
    <div className="card stack" style={{ '--g': '4px' }}><div className="row between"><span className="eyebrow">My car</span>{/* M-3.10: a second car is Phase 2 */}<span className="row" style={{ '--g': '6px' }}><Phase2><Btn id="add-car" kind="sm ghost" icon={Plus} onClick={() => setSheet('car')}>Add</Btn></Phase2></span></div>
      {/* A04: special care saved on the car shows here, so it is not asked again */}
      <div className="list">{s.me.cars.map((c, i) => { const care = careOf(c); return <Row key={c.desc + i} icon={Car} title={c.desc} sub={[c.plate && c.plate !== '–' ? `${c.size} · plate ${c.plate}` : c.size, care && care.label].filter(Boolean).join(' · ')} right={<button id={'car-edit-' + i} className="btn sm line" onClick={() => setSheet('car' + i)}>Edit</button>} /> })}</div></div>
    <div className="card stack" style={{ '--g': '4px' }}><div className="row between"><span className="eyebrow">Where we wash it</span><Btn id="add-place" kind="sm ghost" icon={Plus} onClick={() => setSheet('place')}>Add</Btn></div>
      <div className="list">{s.me.places.map((p, i) => <Row key={p.address + i} icon={MapPin} title={p.address} sub={<>{[p.label, p.note, p.permAt && 'permission confirmed ' + shortDay(p.permAt)].filter(Boolean).join(' · ')}{/* M-2.5 */}{outOfArea(s, p.address) && <Phase2 tag={false}><span className="badge warn noservice">No service here yet</span></Phase2>}</>} right={<button id={'place-edit-' + i} className="btn sm line" onClick={() => setSheet('place' + i)}>Edit</button>} />)}</div>
      {anyOut && <Phase2 block><span className="muted xs">You can still ask for an estimate when you book.</span></Phase2>}</div>
    </div><div className="stack">
    <Section title="Payment"><div className="list"><Row icon={CreditCard} title={s.me.card} sub="Stored by Stripe. We only see the last 4 digits." right={<>{/* M-2.7 */}{expired && <Badge tone="bad">Expired {s.me.cardExp}</Badge>}<button className="btn sm ghost" onClick={() => setSheet('pay')}>Change</button></>} />
      <Row icon={ShieldCheck} title="Keep my card for next time" sub={s.me.keepCard ? 'Saved with Stripe for your next booking.' : 'You add a card each time you book.'} right={<Switch on={!!s.me.keepCard} label="Keep my card for next time" onChange={(v) => set((p) => ({ me: { ...p.me, keepCard: v } }))} />} /></div>
      </Section>
    {s.me.credit > 0 && <div className="card tint-mint row"><span className="av" style={{ background: 'var(--surface)', color: 'var(--ink)', width: 48, height: 48 }}>${s.me.credit}</span><span className="grow"><b style={{ display: 'block' }}>${s.me.credit} off your next wash</b><span className="small" style={{ display: 'block' }}>{creditInfo(s).why}{/^Your washer was/.test(creditInfo(s).why) ? ' Sorry about that.' : ''} It comes off automatically when you book.</span>{/* M-25.6 */}<b className="small"><CreditValid s={s} /></b></span></div>}
    <div className="card stack" id="pref-washers" style={{ '--g': '4px' }}><span className="eyebrow">Preferred washer</span>
      {washerOf(s, s.me.preferred) ? <div className="list"><Row av={washerOf(s, s.me.preferred).name} title={shortName(washerOf(s, s.me.preferred).name)} sub="We ask them first when you book. If they’re busy, another washer comes." right={<button id="pref-remove" className="btn sm line" onClick={() => { set((p) => ({ me: { ...p.me, preferred: null } })); toast('Removed. We’ll send the nearest washer.') }}>Remove</button>} /></div>
        : <span className="muted small">None yet. After a wash, choose “Yes, send again” and we’ll ask that washer first.</span>}
      {(s.me.blocked || []).filter((id) => washerOf(s, id)).map((id) => <div className="row between" key={id}><span className="small">Not sent again: {shortName(washerOf(s, id).name)}</span><button className="btn sm ghost" onClick={() => { set((p) => ({ me: { ...p.me, blocked: (p.me.blocked || []).filter((x) => x !== id) } })); toast('Undone') }}>Undo</button></div>)}</div>
    <div className="card stack" style={{ '--g': '8px' }}><div className="row between"><span className="eyebrow">Upcoming</span><A to="washes" className="small" style={{ color: 'var(--link)', fontWeight: 600 }}>All washes</A></div>
      {up.length ? up.map((r) => <A key={r.id} to={(r.status === 'quote' || r.status === 'quoted' ? 'quote-' : 'wash-') + r.id} className="row between top"><span><b style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="muted small">{r.when}{washerOf(s, r.washerId) ? ', washer: ' + washerOf(s, r.washerId).name.split(' ')[0] : ''}</span></span><span className="stack" style={{ '--g': '4px', alignItems: 'flex-end' }}><b className="num">{priceOf(r)}</b><Badge tone="info">{['matched', 'enroute', 'arrived', 'washing'].includes(r.status) ? 'Booked' : STATUS[r.status][0]}</Badge></span></A>) : <span className="muted small">No upcoming washes.</span>}</div>
    <div className="grid" style={{ '--min': '150px', '--g': '10px' }}><div className="card flat"><div className="big">{done.length}</div><span className="muted small">washes completed</span></div><div className="card flat"><div className="big">${done.reduce((a, r) => a + (typeof r.price === 'number' ? r.price : 0), 0)}</div><span className="muted small">spent in total</span></div></div>
    </div></div>
    <NotifSection onEmail={() => setSheet('me')} />
    <LookSections theme={theme} setTheme={setTheme} />
    <PrivacySection />
    <HelpLegal />
    {/* S-1.6: the washer side shows only when an approved washer account exists on this number */}
    {s.wapp && s.wapp.status === 'approved' && <Section title="Washer side"><div className="list"><Row icon={RefreshCw} title="Switch to your washer side" sub="Same phone number, one account: choose which side to open." to={s.wapp.setupDone ? 'w-offers' : 'w-setup'} /></div></Section>}
    <SignOutRows />
    <Sheet net open={sheet === 'me'} onClose={() => setSheet(null)} title="Personal info"><PersonalForm key={sheet} me={s.me} onPhone={() => setSheet('phone')} onDone={(v) => { set((p) => ({ me: { ...p.me, ...v } })); setSheet(null); toast('Saved') }} /></Sheet>
    <Sheet net open={sheet === 'phone'} onClose={() => setSheet(null)} title="Change your mobile number">{sheet === 'phone' && <PhoneChange me={s.me} onDone={(ph) => { set((p) => ({ me: { ...p.me, phone: ph }, requests: p.requests.map((r) => r.mine ? { ...r, phone: ph } : r) })); setSheet(null); toast('Number changed. We told your old number.') }} />}</Sheet>
    <CardSheet open={sheet === 'pay'} onClose={() => setSheet(null)} cta="Save card" onDone={(label) => { set((p) => ({ me: { ...p.me, card: label, cardExp: undefined } })); setSheet(null); toast(label + ' saved') }} />
    <Sheet net open={!!sheet && sheet.startsWith('car')} onClose={() => setSheet(null)} title={sheet === 'car' ? 'Add a car' : 'Edit car'}>{sheet && sheet.startsWith('car') && <AddCar key={sheet} init={sheet.length > 3 ? s.me.cars[Number(sheet.slice(3))] : undefined} onDone={(c) => { const i = sheet.length > 3 ? Number(sheet.slice(3)) : -1; set((p) => ({ me: { ...p.me, cars: i < 0 ? [...p.me.cars, c] : p.me.cars.map((x, k) => k === i ? c : x) } })); setSheet(null) }} />}
      {sheet && sheet.length > 3 && sheet.startsWith('car') && <RemoveOrWhy what="car" wash={usedBy(s, 'car', s.me.cars[Number(sheet.slice(3))])} onRemove={() => { const i = Number(sheet.slice(3)); set((p) => ({ me: { ...p.me, cars: p.me.cars.filter((_, k) => k !== i) } })); setSheet(null); toast('Car removed') }} />}</Sheet>
    {/* M-2.3: a new place starts empty (it used to copy the first place's note) */}
    <Sheet net open={!!sheet && sheet.startsWith('place')} onClose={() => setSheet(null)} title={sheet === 'place' ? 'Add a place' : 'Edit place'}>{sheet && sheet.startsWith('place') && <AddPlace key={sheet} init={sheet.length > 5 ? s.me.places[Number(sheet.slice(5))] : undefined} onDone={(c) => { const i = sheet.length > 5 ? Number(sheet.slice(5)) : -1; set((p) => ({ me: { ...p.me, places: i < 0 ? [...p.me.places, c] : p.me.places.map((x, k) => k === i ? c : x) } })); setSheet(null) }} />}
      {sheet && sheet.length > 5 && sheet.startsWith('place') && <RemoveOrWhy what="place" wash={usedBy(s, 'place', s.me.places[Number(sheet.slice(5))])} onRemove={() => { const i = Number(sheet.slice(5)); set((p) => ({ me: { ...p.me, places: p.me.places.filter((_, k) => k !== i) } })); setSheet(null); toast('Place removed') }} />}</Sheet>
  </Page>
}
/* M-24.2: name and email can be edited; a new email is confirmed with a code texted to the phone (sample: any 6 digits) */
function PersonalForm({ me, onDone, onPhone }) { const [n, setN] = useState(me.name || ''), [e, setE] = useState(me.email || ''), [err, setErr] = useState(''), [ask, setAsk] = useState(false), [code, setCode] = useState('')
  const changed = e.trim() !== (me.email || '') && !!e.trim(), save = () => onDone({ name: n.trim(), email: e.trim() || undefined })
  if (ask) return <form className="stack" onSubmit={(ev) => { ev.preventDefault(); if (code.length < 6) return setErr('Enter the 6-digit code.'); save() }}><p className="small">To change your email to <b>{e.trim()}</b>, enter the 6-digit code we texted to {me.phone}.</p>
    <Field label="Code" hint="Sample: any 6 digits work. No text is sent."><Input id="me-code" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} placeholder="123456" value={code} onChange={(x) => { setCode(x.target.value.replace(/\D/g, '').slice(0, 6)); setErr('') }} /></Field>{err && <span className="err" role="alert">{err}</span>}
    <button className="btn block" disabled={code.length < 6}>Confirm and save</button><button type="button" className="btn ghost" onClick={() => { setAsk(false); setCode(''); setErr('') }}>Back</button></form>
  return <form className="stack" onSubmit={(ev) => { ev.preventDefault(); if (n.trim().length < 2) return setErr('Add your name.'); if (e.trim() && !/^\S+@\S+\.\S+$/.test(e.trim())) return setErr('That email doesn’t look right.'); setErr(''); if (changed) return setAsk(true); save() }}><Field label="Name"><Input id="me-name" autoComplete="name" value={n} onChange={(x) => setN(x.target.value)} /></Field><Field label="Email (for receipts and reminders)" hint={changed ? 'We text you a code to confirm the new email.' : undefined}><Input id="me-email" type="email" autoComplete="email" value={e} onChange={(x) => setE(x.target.value)} /></Field>{err && <span className="err" role="alert">{err}</span>}<button className="btn block">{changed ? 'Text me a code' : 'Save'}</button>
    {/* M-24.3 (Phase 2) */}
    {onPhone && <Phase2 block><div className="row between phonerow" style={{ '--g': '8px' }}><span className="small"><b style={{ display: 'block' }}>{me.phone}</b><span className="muted">Mobile number</span></span><button type="button" id="me-phone-change" className="btn sm line" onClick={onPhone}>Change</button></div></Phase2>}</form> }
/* M-24.3 (Phase 2): a new mobile number: a code to the current phone, then the new number and its code; the old number is told */
function PhoneChange({ me, onDone }) { const [step, setStep] = useState(0), [code, setCode] = useState(''), [phone, setPhone] = useState(''), ok = phone.replace(/\D/g, '').length >= 10, same = phone === me.phone
  const box = (id) => <Field label="Code" hint="Sample: any 6 digits work. No text is sent."><Input id={id} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} placeholder="123456" value={code} onChange={(x) => setCode(x.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
  if (step === 0) return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) { setCode(''); setStep(1) } }}><p className="small">First, enter the 6-digit code we texted to your current number, {me.phone}.</p>{box('ph-code0')}<button className="btn block" disabled={code.length < 6}>Continue</button>
    <a className="lnk small" href="#help">I can’t use that number any more</a></form>
  if (step === 1) return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok && !same) { setCode(''); setStep(2) } }}><Field label="New mobile number" hint="Sample: type any 10 digits. No text is sent." err={same ? 'That is your current number.' : undefined}><Input id="ph-new" type="tel" inputMode="tel" autoComplete="tel" autoFocus placeholder="(650) 555-0199" value={phone} onChange={(x) => setPhone(typePhone(x.target.value))} /></Field><button className="btn block" disabled={!ok || same}>Text me a code</button></form>
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); code.length === 6 && onDone(phone) }}><p className="small">Enter the 6-digit code we texted to {phone}. Your washes, cars and places stay as they are; we tell your old number about the change.</p>{box('ph-code1')}<button className="btn block" disabled={code.length < 6}>Change my number</button><button type="button" className="btn ghost" onClick={() => { setCode(''); setStep(1) }}>Use a different number</button></form> }
/* M-2.2: a wrong plate says why, and the price tier of the vehicle type shows under the chips */
const PLATE_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,8}[A-Za-z0-9]$/
function AddCar({ onDone, init }) { const [size, setSize] = useState(init ? init.size : 'Sedan'), [desc, setDesc] = useState(init ? init.desc : ''), [plate, setPlate] = useState(init ? init.plate : ''), [err, setErr] = useState('')
  const p = (plate || '').replace('–', '').trim(), good = PLATE_RE.test(p) && p.replace(/[^A-Za-z0-9]/g, '').length >= 2 && p.replace(/[^A-Za-z0-9]/g, '').length <= 8
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!desc) return; if (!good) return setErr('Check the plate: 2 to 8 letters and numbers.'); onDone({ ...(init || {}), desc, size, plate: p.toUpperCase() }) }}><Chips options={['Sedan', 'SUV', 'Large SUV or truck']} value={size} onChange={setSize} />
    <span className="muted small pricetier">{size} · {SERVICES.exterior.name} {priceTag('exterior', size)} · {SERVICES.mobile.name} {priceTag('mobile', size)}</span>
    <Field label="Make, model and color"><Input id="car-desc" autoFocus autoCapitalize="words" placeholder="Blue Honda Civic" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field><Field label="License plate" err={err || undefined}><Input id="car-plate" autoCapitalize="characters" autoComplete="off" placeholder="8ABC123" value={plate === '–' ? '' : plate} onChange={(e) => { setPlate(e.target.value); setErr('') }} /></Field><button className="btn" disabled={!desc || !p}>Save car</button></form> }
/* M-2.4: street parking cannot be saved; the reason and the private options are shown (same rule as the chat) */
const SPOTS_OK = ['Driveway or garage', 'Apartment or condo parking', 'Workplace parking', 'Shopping center or other private lot'], STREET = 'Street parking'
/* M-2.3: someone else's lot (apartment, workplace, shopping lot) needs the customer's word that washing is allowed there; the date is kept */
function AddPlace({ onDone, init }) { const { s } = useStore(), [label, setLabel] = useState(init ? init.label : 'Home'), [address, setAddress] = useState(init ? init.address : ''), [note, setNote] = useState(init ? init.note || '' : ''), [parked, setParked] = useState(init ? init.parked || '' : ''), [perm, setPerm] = useState(!!(init && init.permAt)), [err, setErr] = useState('')
  const street = parked === STREET, needPerm = SPOTS_OK.slice(1).includes(parked)
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!address || street) return; if (needPerm && !perm) return setErr('Tick the permission box to save this place.'); onDone({ label, address, note, parked: parked || undefined, permAt: needPerm ? (init && init.permAt) || Date.now() : undefined }) }}><Chips options={['Home', 'Work', 'Other']} value={label} onChange={setLabel} /><Field label="Address"><Input id="pl-addr" autoFocus autoComplete="street-address" placeholder="412 Emerson St, Palo Alto" value={address} onChange={(e) => setAddress(e.target.value)} /></Field>
    {/* M-2.5 (Phase 2): the city or ZIP is checked against the pilot area */}
    {outOfArea(s, address) && <Phase2 block><div className="banner outarea" role="status"><MapPin size={18} /><span><b>No service here yet.</b> You can still ask for an estimate when you book.</span></div></Phase2>}
    <span className="field"><span>Where is the car parked there?</span></span><Chips options={[...SPOTS_OK, STREET]} value={parked} onChange={(v) => { setParked(v); setErr('') }} />
    {street && <div className="banner warn streetno" role="alert"><AlertTriangle size={18} /><span className="grow"><b>We can’t save a street parking spot.</b> Because of local rules we can’t wash cars parked on public streets. A private spot works:<span className="row wrap" style={{ marginTop: 8, '--g': '6px' }}>{SPOTS_OK.map((o) => <button key={o} type="button" className="btn sm line" onClick={() => setParked(o)}>{o}</button>)}</span></span></div>}
    {needPerm && <label className="ck"><input id="pl-perm" type="checkbox" checked={perm} onChange={(e) => { setPerm(e.target.checked); setErr('') }} /><span>I have permission to have my car washed here</span></label>}
    {err && <span className="err" role="alert">{err}</span>}
    <Field label="Access note (optional)" hint="Gate code, parking spot, where the key is."><Input id="pl-note" value={note} onChange={(e) => setNote(e.target.value)} /></Field>{!street && <p className="muted small">We can’t wash cars parked on public streets.</p>}<button className="btn" disabled={!address || street}>Save place</button></form> }

/* Settings: one place for the app's own settings, help and legal; opens without signing in. Prototype tools are not here (top-right icon, removed before launch) */
export function Settings({ theme, setTheme }) {
  const { s, set, toast } = useStore(), [sheet, setSheet] = useState(null)
  return <Page w="760px" title="Settings">
    <LookSections theme={theme} setTheme={setTheme} />
    <NotifSection onEmail={() => setSheet('me')} />
    <PrivacySection />
    <HelpLegal />
    <SignOutRows />
    <Sheet net open={sheet === 'me'} onClose={() => setSheet(null)} title="Personal info"><PersonalForm key={sheet} me={s.me} onDone={(v) => { set((p) => ({ me: { ...p.me, ...v } })); setSheet(null); toast('Saved') }} /></Sheet>
  </Page>
}
/* M-22.2: refused while a wash is open; otherwise confirmed by typing DELETE, then signed out with a plain list of what is kept */
function DeleteAccount({ done, onDone, onClose }) { const { s, set } = useStore(), [typed, setTyped] = useState(''), open = openWashes(s)
  const show = (s.setup && s.setup.photoDays) || 90, keep = (s.setup && s.setup.photoKeepDays) || 180
  const kept = <ul className="keptlist small"><li><b>Kept:</b> payment and receipt records, as the law requires. Financial records are kept for 7 years (proposed, pending legal review).</li><li><b>Photos:</b> wash photos follow the usual rule: shown for {show} days, deleted after {keep} days.</li><li><b>Deleted:</b> everything else, including your name, email, cars, places and preferences.</li></ul>
  if (done) return <><p className="small">You’re signed out. Here is what happens to your data:</p>{kept}<Btn onClick={onClose}>Done</Btn></>
  if (open.length) return <><p className="small">You can’t delete your account while a wash is open. Cancel it first, or wait until it’s done.</p>
    <div className="list">{open.map((r) => <Row key={r.id} icon={CalendarCheck} title={SERVICES[r.service].name} sub={r.when} to={(r.status === 'quote' || r.status === 'quoted' ? 'quote-' : 'wash-') + r.id} />)}</div>
    <Btn to="washes" onClick={onClose}>See my washes</Btn><Btn kind="ghost" onClick={onClose}>Keep my account</Btn></>
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); if (typed !== 'DELETE') return; set((p) => ({ signedIn: false, me: { ...p.me, cars: [], places: [], email: undefined, dataReq: undefined } })); onDone() }}>
    <p className="small">This can’t be undone. You’ll be signed out.</p>{kept}
    <Field label="Type DELETE to confirm"><Input id="del-confirm" autoComplete="off" autoCapitalize="characters" placeholder="DELETE" value={typed} onChange={(e) => setTyped(e.target.value)} /></Field>
    <button className="btn danger" disabled={typed !== 'DELETE'}>Delete my account</button><Btn kind="ghost" onClick={onClose}>Keep my account</Btn></form> }
/* M-22.3: a data copy is asked from the team; the pending request shows its date and status */
function DataCopy() { const { s, set, toast } = useStore(), dr = s.me.dataReq
  const ask = () => { set((p) => ({ me: { ...p.me, dataReq: { at: Date.now(), status: 'Received' } }, messages: [{ id: 'm' + Date.now() + 'd', name: p.me.name, topic: 'Data request', phone: p.me.phone, ago: 'Just now', open: true, thread: [['them', `Asked for a copy of their data: profile, washes and consents. Answer within 45 days.${p.me.email ? ' Send it to ' + p.me.email + '.' : ' No email on file: ask for one first.'}`]] }, ...p.messages] })); toast('Request received.') }
  return <div className="card stack datacopy" style={{ '--g': '8px' }}><b>A copy of my data</b>
    {dr ? <><p className="small" role="status">Request received. We’ll email your data; we answer within 45 days.</p><KV rows={[['Requested', new Date(dr.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })], ['Status', dr.status || 'Received']]} />{!s.me.email && <p className="muted xs">We don’t have your email yet. Add it under Account, Personal info.</p>}</>
      : <><p className="muted small">Your profile, your washes and what you agreed to, sent to your email.</p><div><button className="btn sm line" onClick={ask}>Request a copy of my data</button></div></>}</div> }
/* S-26.9: an old version of the app must update; an open wash stays visible */
export function UpdateRequired() { const { s, toast } = useStore(), open = s.signedIn ? openWashes(s) : []
  return <Page narrow><div className="updreq stack"><Empty icon={RefreshCw} title="Update WashCarts to continue" sub="This version is too old to book or pay safely."><Btn onClick={() => toast('Sample: this would open the update.')}>Update now</Btn></Empty>
    {open.length > 0 && <div className="card stack" style={{ '--g': '8px' }}><span className="eyebrow">Your washes are still on</span>{open.map((r) => <div key={r.id} className="row between top"><span><b style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="muted small">{r.when}</span></span><span className="muted small" style={{ textAlign: 'right' }}>{r.address}</span></div>)}</div>}</div></Page> }
/* S-26.10 (Later): planned maintenance. Booked washes go ahead and messages still arrive */
export function Maintenance() { const { s } = useStore(), open = s.signedIn ? openWashes(s).filter((r) => !isQuote(r)) : []
  if (pilotOnly(s)) return <NotFound />
  return <Page narrow><div className="updreq stack"><Empty icon={Wrench} title="We’re doing maintenance until 6 AM" sub="Washes already booked go ahead and you still get your messages."><P2Tag later /><Btn kind="line" to="help">Contact us</Btn></Empty>
    {open.length > 0 && <div className="card stack" style={{ '--g': '8px' }}><span className="eyebrow">Your washes are still on</span>{open.map((r) => <div key={r.id} className="row between top"><span><b style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="muted small">{r.when}</span></span><span className="muted small" style={{ textAlign: 'right' }}>{r.address}</span></div>)}</div>}</div></Page> }
export function Help() {
  const { set } = useStore(), [topic, setTopic] = useState(''), [msg, setMsg] = useState(''), [phone, setPhone] = useState(''), [name, setName] = useState(''), [sent, setSent] = useState(false)
  const ok = topic && msg.trim().length > 4 && phone.replace(/\D/g, '').length >= 10
  return <Page w="1040px" back="home" title={<><span className="muted">Something wrong?</span> Tell us.</>} sub="Write to us or call. A person on our team reads every message.">
    <div className="grid" style={{ '--min': '320px', '--g': '40px' }}>
      <div className="stack">
        <div className="card stack" style={{ '--g': '10px' }}><span className="eyebrow">Call or text</span><div className="row"><span className="ic"><Phone size={19} /></span><span className="grow"><b className="big" style={{ fontSize: '1.2rem' }}>(___) ___-____</b><span className="muted small" style={{ display: 'block' }}>Hours to be confirmed</span></span><span className="tagx">Placeholder</span></div></div>
        <div className="card stack"><span className="eyebrow">Send a message</span>{sent ? <div className="card tint-mint stack"><b>Message received.</b><span className="small">Reference WC-1043. We’ll text you at {phone}.</span><Btn kind="line sm" style={{ alignSelf: 'start' }} onClick={() => { setSent(false); setMsg('') }}>Send another</Btn></div>
        : <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!ok) return; set((p) => ({ messages: [{ id: 'm' + Date.now(), name: name || p.me.name, topic, phone, ago: 'Just now', open: true, thread: [['them', msg]] }, ...p.messages] })); setSent(true) }}>
          <Chips options={['A question', 'A problem with a wash', 'Damage or a missing item', 'Payment', 'Something else']} value={topic} onChange={setTopic} />
          <Field label="Your name"><Input id="h-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Mobile number"><Input id="h-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(650) 555-0123" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <Field label="What happened?"><textarea id="h-msg" className="input" rows={4} placeholder="Tell us about it. If it’s about a wash, add the date." value={msg} onChange={(e) => setMsg(e.target.value)} /></Field>
          <label className="btn line sm" style={{ alignSelf: 'start' }}><Camera size={16} />Add photos<input type="file" accept="image/*" multiple hidden /></label>
          <NetGuard id="net-line"><button className="btn" disabled={!ok}>Send message</button></NetGuard><span className="muted xs">Sample: nothing is sent.</span></form>}</div>
        <div className="card stack" style={{ '--g': '10px' }}><span className="eyebrow">What happens next</span>{['We text you back at your mobile number.', 'If it’s about a wash, we look at the before and after photos from that job.', 'Not happy with the result? Tell us within 24 hours and we arrange a free re-wash.'].map((t, i) => <span key={i} className="row top" style={{ '--g': '10px' }}><span className="numdot">{i + 1}</span><span>{t}</span></span>)}</div>
        <p className="muted xs"><b>WashCarts</b> is operated by Lets Wash Inc., 800 N King Street, Suite 304, Wilmington, DE 19801, United States. Phone: [phone number]. WashCarts is a marketplace: washes are done by independent washers.</p>
        <p className="muted xs">California residents can also contact the Complaint Assistance Unit of the Division of Consumer Services, California Department of Consumer Affairs, at 1625 North Market Blvd., Suite N 112, Sacramento, CA 95834, or (800) 952-5210.</p>
      </div>
      <Section title="Common questions"><Faq /></Section>
    </div>
  </Page>
}
/* marketing texts need their own consent (TCPA): never on by default, never a condition of booking, so it is made prominent instead */
export const MarketingCard = ({ on, onChange, title = 'Text me deals and offers', sub = 'Discounts, new services and seasonal offers. Up to 4 texts a month. Not needed to book.' }) =>
  <div className={'card row top mkt' + (on ? ' on' : '')}><span className="ic" style={{ background: on ? 'var(--ok)' : 'var(--blue)', color: '#fff' }}><Megaphone size={19} /></span><span className="grow"><b style={{ display: 'block' }}>{title}</b><span className="small">{sub}</span><span className="xs muted" style={{ display: 'block', marginTop: 4 }}>Message and data rates may apply. Reply STOP to opt out.</span></span><Switch on={on} label={title} onChange={onChange} /></div>
/* asks the browser for notification permission when it is turned on; on an iPhone this only works once the site is added to the Home Screen */
export const askPush = async () => { try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission() } catch { } }
export const Legal = ({ kind }) => <Page narrow title={kind === 'terms' ? 'Terms of Service' : 'Privacy Policy'} sub="Placeholder outline. The final text needs legal review before launch." back="home"><LegalBody kind={kind} /></Page>
export const LegalBody = ({ kind }) => { const { s } = useStore(), show = (s.setup && s.setup.photoDays) || 90, keep = (s.setup && s.setup.photoKeepDays) || 180
  return <div className="stack" style={{ '--g': '18px' }}>{(kind === 'terms' ? [['The service', `${BRAND.name} is a marketplace that connects you with independent washers, mobile detailers and partner shops. They are not employees.`], ['Prices and payment', 'You see the price before you book. Your card is charged after the job is done.'], ['Cancelling', 'Free to cancel any time before the wash starts. Nothing is charged. If you stop a wash after it has started, you only pay for the part that was done.'], ['Where we wash', 'Private property only, with permission where it is needed. Never on public streets.'], ['Your car and belongings', 'Please remove valuables and personal items before the wash. If you think the wash caused damage, tell us within 24 hours with photos: we look into it, work with the washer and insurers as needed, and responsibility is assessed under the law.'], ['Re-wash', 'If the result is not right, tell us within 24 hours and we arrange a free re-wash.']]
    : [['What we collect', 'Your name, mobile number, car, addresses and wash history. Photos your washer takes of your car.'], ['Payment details', 'Cards are stored by Stripe. We only see the last 4 digits.'], ['Text messages', 'We text you about your wash. Deals and offers only if you turn them on. Reply STOP to opt out.'], ['Who sees your details', 'Your washer sees your first name, car, plate, address and access note for the job. You see your washer’s first name, last initial and photo.'], ['How long we keep photos', `Before and after photos are shown on your wash page for ${show} days and deleted after ${keep} days, unless a complaint, damage report or payment dispute is open.`], ['Cookies and tracking', 'You can reject analytics and ad tracking in Settings. The site works fully either way.'], ['Your choices', 'Ask us to export or delete your profile from Help.']]).map(([t, d]) => <div key={t}><h2 className="h3">{t}</h2><p className="muted">{d}</p></div>)}</div> }
