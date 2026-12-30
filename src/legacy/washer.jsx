import { ArrowRight, Plus, Clock, MapPin, Navigation, Camera, Check, ShieldCheck, FileText, Wallet, Star, Car, BookOpen, AlertTriangle, Bell, Landmark, LifeBuoy, Lock, Play, Upload, KeyRound, PhoneCall, CalendarClock, Gift, BellRing, MessageSquare, Siren, Zap, Scale, Home, ListChecks, SkipForward, ChevronDown, WifiOff, LogOut, Palette, Globe, Download, RotateCcw, UserCheck, CalendarDays, BarChart3, ImageIcon } from 'lucide-react'
import React, { useState, useRef, useEffect } from 'react'
import { Btn, Badge, Field, Input, Chips, Switch, Row, KV, Section, Empty, Sheet, Photo, MapArt, Face, CarArt as CarPhoto, Phase2, P2Tag, Seg, NetGuard, NetNote } from '@/components/ui'
import { go } from '@/lib/router'
import { useStore } from '@/store/use-store'
import { useTheme } from '@/lib/hooks/use-theme'
import { useTick } from '@/lib/hooks/use-tick'
import { mmss } from '@/lib/format'
import { BRAND } from '@/config/brand'
import { AREAS } from '@/config/pilot'
import { SERVICES, EXTRAS } from '@/config/services'
import { addonsOn, pilotOnly, isOffline } from '@/config/phases'
import { needsPin, extrasFor, extraPending, acceptExtra, careOf, addsOf, levelFor, opensCar, hoursUntil } from '@/features/booking/utils/request'
import { washerOf, whyNot, nearFor, winOf, TRAVEL_NO, preferredFor } from '@/features/matching/utils/matching'
import { SPOTS, MARKS, picsOf } from '@/features/washer/utils/job-photos'
import { Page } from '@/components/layout/page'
import { NotFound } from '@/components/pages/not-found-page'
import { MarketingCard, askPush } from './customer'
import { LicenseNotice, CamGate } from './onboard'

/* 18 Dec: the car is photographed from four sides before and after the wash. r.before / r.after stay the count (0–4); r.beforeSides / r.afterSides list the sides taken. Older data has the count only: read as front, back */
const SIDES = [['front', 'Front'], ['back', 'Back'], ['left', 'Left'], ['right', 'Right']]
const sidesOf = (r, at) => Array.isArray(r[at + 'Sides']) ? r[at + 'Sides'] : SIDES.slice(0, Math.min(r[at] || 0, 4)).map(([k]) => k)
/* the job record and the job summary: one before/after pair per side taken (four on a current wash, two on an older one) */
const SidePairs = ({ r, id }) => { const b = sidesOf(r, 'before'), a = sidesOf(r, 'after'), show = SIDES.filter(([k]) => b.includes(k) || a.includes(k)), list = show.length ? show : SIDES
  return <div className="grid" id={id} style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', '--g': '8px' }}>{list.map(([k, l]) => <React.Fragment key={k}><Photo label={'Before · ' + l} full={b.includes(k) || !show.length} /><Photo label={'After · ' + l} clean full={a.includes(k) || !show.length} /></React.Fragment>)}</div> }
const sidePatch = (r, at, k) => { const have = sidesOf(r, at), nk = k || (SIDES.find(([x]) => !have.includes(x)) || [])[0]; if (!nk || have.includes(nk)) return null; const l = [...have, nk]; return { [at]: l.length, [at + 'Sides']: l } }
const SidePhotos = ({ r, at }) => { const { req } = useStore(), have = sidesOf(r, at), add = (k) => { const pt = sidePatch(r, at, k); if (pt) req(r.id, pt) }
  return <div className="stack sides4" id={at + '-sides'} style={{ '--g': '8px' }}><span className="row between"><b className="small">Front, back, left, right</b><Badge tone={have.length >= 4 ? 'ok' : 'warn'}><span id={at + '-count'}>{have.length} of 4</span></Badge></span>
    <div className="grid" style={{ '--min': '140px', '--g': '8px' }}>{SIDES.map(([k, l]) => <Photo key={k} label={l} clean={at === 'after'} full={have.includes(k)} onAdd={() => add(k)} />)}</div></div> }
/* any number of extra photos: each damage found before the wash gets its own photo, place and kind */
function MorePhotos({ r, at }) {
  const { set, toast } = useStore(), [open, setOpen] = useState(false), [taken, setTaken] = useState(false), [where, setWhere] = useState(''), [what, setWhat] = useState(''), [note, setNote] = useState('')
  const list = picsOf(r, at), dmg = at === 'before', ready = taken && where && (!dmg || what)
  const put = (fn) => set((p) => ({ requests: p.requests.map((x) => x.id === r.id ? { ...x, pics: fn(x.pics || []) } : x) }))
  const close = () => { setOpen(false); setTaken(false); setWhere(''); setWhat(''); setNote('') }
  const save = () => { put((l) => [...l, { id: 'p' + Date.now(), at, dmg, where, what: dmg ? what : '', note: note.trim() }]); toast(dmg ? `${what} on the ${where.toLowerCase()} saved. ${r.customer.split(' ')[0]} sees it.` : 'Photo added'); close() }
  return <div className="card stack" style={{ '--g': '10px' }}>
    <span className="row between"><b>{dmg ? 'Record existing damage' : 'More after photos'}</b>{dmg ? <Badge tone={list.length || r.noDmg ? 'ok' : 'warn'}>{list.length ? list.length + ' recorded' : r.noDmg ? 'None found' : 'Required'}</Badge> : list.length > 0 && <span className="muted small">{list.length} added</span>}</span>
    <span className="muted small">{dmg ? 'Scratches, dents or chips that are already there? Take one photo of each before you start. It protects you if the customer asks later.' : 'Optional. A close-up of the wheels, the inside or anything the customer asked about.'}</span>
    {list.length > 0 && <div className="grid" style={{ '--min': '110px', '--g': '8px' }}>{list.map((x) => <Photo key={x.id} full clean={!dmg} dmg={dmg} label={dmg ? `${x.what} · ${x.where}` : x.where} onRemove={() => put((l) => l.filter((y) => y.id !== x.id))} />)}</div>}
    <Btn kind="line sm" icon={Camera} style={{ alignSelf: 'start' }} onClick={() => setOpen(true)}>{dmg ? (list.length ? 'Add another damage photo' : 'Add a damage photo') : 'Add a photo'}</Btn>
    {/* W-26.2: record the damage, or say there is none, before the wash can start */}
    {dmg && <><label className="check"><input id="no-dmg" type="checkbox" checked={!!r.noDmg && !list.length} disabled={list.length > 0} onChange={(e) => set((p) => ({ requests: p.requests.map((x) => x.id === r.id ? { ...x, noDmg: e.target.checked, log: e.target.checked ? [...x.log, ['Washer checked the car: no existing damage found', 'Just now']] : x.log } : x) }))} />No existing damage found</label>
      <div className="banner warn"><AlertTriangle size={18} /><span>Damage you don’t record before starting may be attributed to this job.</span></div></>}
    <Sheet open={open} onClose={close} title={dmg ? 'Photo of existing damage' : 'Add an after photo'}>
      {/* W-11.8: damage photos use the guided camera */}{dmg && !taken ? <GuidedCam id={'pic-' + at} tip="Close-up, don’t touch the car" onShot={() => setTaken(true)} /> : dmg ? <div className="photo full dmg"><CarPhoto /><em>Photo taken</em><button type="button" className="ph-x" aria-label="Retake the photo" onClick={() => setTaken(false)}>×</button></div>
      : <label className={'photo' + (taken ? ' full' : '')} style={{ cursor: 'pointer' }}>{taken ? <><CarPhoto clean={!dmg} /><em>Photo taken · tap to retake</em></> : <span className="stack center" style={{ '--g': '4px' }}><Camera size={22} />Take the photo</span>}<input id={'pic-' + at} type="file" accept="image/*" capture="environment" hidden onChange={() => setTaken(true)} /></label>}
      <span className="eyebrow">Where on the car</span><Chips options={SPOTS} value={where} onChange={setWhere} />
      {dmg && <><span className="eyebrow">What is it</span><Chips options={MARKS} value={what} onChange={setWhat} /></>}
      <textarea className="input" rows={2} placeholder={dmg ? 'Size or detail (optional), e.g. about 3 inches' : 'Note (optional)'} value={note} onChange={(e) => setNote(e.target.value)} />
      <Btn disabled={!ready} onClick={save}>Save photo</Btn><Btn kind="ghost" onClick={close}>Cancel</Btn></Sheet>
  </div>
}
/* the washer sees the car needs more than booked: one add-on, a photo, then wait for the yes */
function SuggestExtra({ r }) {
  const { s, req, toast } = useStore(), [open, setOpen] = useState(false), [k, setK] = useState(''), [amt, setAmt] = useState(0), [note, setNote] = useState(''), [shots, setShots] = useState(0)
  const cust = r.customer.split(' ')[0], list = extrasFor(r).filter((e) => !(e.k === 'dirty' && r.extraPref === 'none')), cat = EXTRAS.find((e) => e.k === k)
  const close = () => { setOpen(false); setK(''); setAmt(0); setNote(''); setShots(0) }
  if (r.hold || (!addonsOn(s) && !extraPending(r))) return null
  if (extraPending(r)) return <div className="banner warn"><Clock size={18} /><span>{r.extra.status === 'team' ? <>Our team is checking your suggestion: <b>{r.extra.label}</b>. Don’t start yet; we text you in a few minutes.</> : <>Waiting for {cust}’s answer: <b>{r.extra.label}{r.extra.amount ? ` +$${r.extra.amount}` : ''}</b>. Don’t start yet.</>}</span></div>
  const ready = cat && shots > 0 && (!cat.amounts || amt) && (!cat.special || note.trim().length > 3)
  const send = () => { const amount = cat.amounts ? amt : cat.amount || 0
/* M-32.3: "approve up to $20" chosen at booking: nothing is asked, the customer only gets a message */
if (k === 'dirty' && r.extraPref === 'auto20' && amount <= 20) { req(r.id, (x) => acceptExtra({ ...x, extra: { k, label: cat.label, amount, by: 'washer', auto: true, photos: shots, note: note.trim(), at: Date.now() } }), `Marco suggested ${cat.label} +$${amount}: approved automatically (the customer chose “up to $20” at booking)`); req(r.id, {}, `Emailed the customer: ${cat.label} +$${amount} added, as chosen at booking`); toast(`Approved automatically: ${cust} chose this at booking. You can start.`); return close() }
    req(r.id, { extra: { k, label: cat.label, amount, status: cat.team ? 'team' : 'asked', by: 'washer', photos: shots, note: note.trim(), at: Date.now() } }, `Marco suggested ${cat.label}${amount ? ' +$' + amount : ''}: ${cat.team ? 'sent to the team' : 'sent to ' + cust}`)
    toast(cat.team ? 'Sent to our team. They check it, then ask the customer.' : `Sent to ${cust}. Wait for the answer before you start.`); close() }
  return <div className="card stack" style={{ '--g': '8px' }}>
    <span className="row between"><b>Needs more than booked?</b>{(r.adds || []).length > 0 && <span className="muted small">Added: {r.adds.map((a) => a.label).join(', ')}</span>}</span>
{r.extraPref === 'none' && <span className="muted small" id="no-extra">{cust} chose no extra charge at booking: a more thorough wash can’t be added. Do the wash as booked.</span>}
    {r.extra && r.extra.status === 'declined' && <span className="small">{cust} said no to {r.extra.label}. Do the wash as booked.</span>}
    {r.extra && r.extra.status === 'rejected' && <span className="small">Our team didn’t send {r.extra.label} to {cust}. Do the wash as booked.</span>}
    <span className="muted small">Suggest an add-on with a photo. Nothing is added without {cust}’s yes, and you don’t start until they answer.</span>
    {list.length > 0 && <Btn kind="line sm" icon={Plus} style={{ alignSelf: 'start' }} onClick={() => setOpen(true)}>Suggest an add-on</Btn>}
    <Sheet net open={open} onClose={close} title="Suggest an add-on">
      <div className="tray-list">{list.map((e) => <button key={e.k} type="button" className={'chip two' + (k === e.k ? ' on' : '')} aria-pressed={k === e.k} onClick={() => { setK(e.k); setAmt(0) }}><span className="grow">{e.label}{e.amount ? ` · +$${e.amount}` : e.amounts ? ' · +$10 to $20' : ' · team sets the price'}<small>{e.sub}{e.team ? '. Our team checks it first' : ''}</small></span></button>)}</div>
      {cat && cat.amounts && <><span className="eyebrow">How much more</span><div className="row wrap" style={{ '--g': '8px' }}>{cat.amounts.map((a) => <button key={a} type="button" className={'chip' + (amt === a ? ' on' : '')} onClick={() => setAmt(a)}>+${a}</button>)}</div></>}
      {cat && <textarea className="input" rows={2} placeholder={cat.special ? 'What is it? e.g. lots of dog hair on the back seats' : 'Note for the customer (optional)'} value={note} onChange={(e) => setNote(e.target.value)} />}
      {cat && <label className="btn line sm" style={{ alignSelf: 'start' }}><Camera size={16} />{shots ? `${shots} photo${shots > 1 ? 's' : ''} added · add another` : 'Add a photo (required)'}<input id="extra-photo" type="file" accept="image/*" capture="environment" hidden onChange={() => setShots(shots + 1)} /></label>}
      {cat && !shots && <button type="button" className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => setShots(1)}>Sample: add a photo</button>}
      <Btn kind="block" disabled={!ready} onClick={send}>{cat && cat.team ? 'Send to our team' : `Send to ${cust}`}</Btn><Btn kind="ghost" onClick={close}>Cancel</Btn></Sheet>
  </div>
}
const NAV_APPS = [
  ['Apple Maps', 'apple', (q) => 'https://maps.apple.com/?daddr=' + q + '&dirflg=d'],
  ['Google Maps', 'google', (q) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + q],
  ['Waze', 'waze', (q) => 'https://waze.com/ul?navigate=yes&q=' + q],
]
/* the phone opens the app itself when it is installed; otherwise the link opens in the browser */
function NavApps({ open, onClose, address }) {
  const q = encodeURIComponent(address || '')
  return <Sheet open={open} onClose={onClose} title="Open directions in"><span className="muted small">{address}</span>
    <div className="navapps">{NAV_APPS.map(([n, k, u]) => <a key={k} className="navapp" href={u(q)} target="_blank" rel="noreferrer" onClick={onClose}><span className={'navico ' + k} aria-hidden="true"><Navigation size={20} /></span><b>{n}</b></a>)}</div>
    <Btn kind="ghost" onClick={onClose}>Cancel</Btn></Sheet>
}
/* ---- local helpers for the Phase 1 decisions of 17 Dec ---- */
const first = (r) => r.customer.split(' ')[0]
/* W-8.9: the request says the car is very dirty */
const isDirty = (r) => !!r.dirty || (r.adds || []).some((a) => a.k === 'dirty') || /very dirty|heavy dirt|mud/i.test(r.condition || '')
/* W-24.10: a hold set here (simulation) or by the team on the Washers page */
const holdOf = (s) => { const t = s.washers.find((x) => x.id === 'w1') || {}, h = s.washer.hold
  return h ? (h === true ? {} : h) : t.hold ? { why: t.holdWhy, len: t.holdFor } : null }
const SamplePhoto = ({ id, n, onAdd, need }) => <span className="row wrap" style={{ '--g': '8px' }}><label className="btn line sm"><Camera size={16} />{n ? `${n} photo${n > 1 ? 's' : ''} added · add another` : `Add a photo (${need ? 'required' : 'optional'})`}<input id={id} type="file" accept="image/*" capture="environment" hidden onChange={onAdd} /></label>{!n && <button type="button" className="btn sm ghost" onClick={onAdd}>Sample: add a photo</button>}</span>
/* ---- round 5 (18 Dec): proposals, guided camera, small shared pieces ---- */
/* amounts that are still proposals: one place, so an approved figure replaces it */
const PROP = { dirtyPay: 5, dirtyFee: 10, waitPay: 12, tripPct: 50, nearMiles: 0.2 }
const Proposed = () => <span className="badge prop" title="Proposed amount, not approved yet">Proposed</span>
const Draft = () => <Badge tone="warn">Draft wording, pending legal review</Badge>
const Sample = () => <span className="badge prop">Sample</span>
const newIssue = (r, kind, note) => ({ id: 'i' + Date.now(), kind, urgent: true, req: r.id, who: 'Marco Diaz (washer)', note, status: 'Open', ago: 'Just now' })
/* "Today, 2–4 PM" -> "2 PM"; "Tomorrow, 10 AM–12 PM" -> "10 AM" */
const startOf = (r) => { const m = /(\d{1,2})(?::(\d\d))?\s*(AM|PM)?\s*[–-]\s*\d{1,2}(?::\d\d)?\s*(AM|PM)/i.exec(r.when || ''); return m ? `${m[1]}${m[2] ? ':' + m[2] : ''} ${(m[3] || m[4]).toUpperCase()}` : '' }
/* W-8.9: the dirty-car extra: the washer's part and what the customer pays */
const dirtyOf = (r) => { const pay = r.dirtyPay || PROP.dirtyPay; return { pay, fee: r.dirtyFee || (r.dirtyPay ? pay * 2 : PROP.dirtyFee) } }
const DirtyVal = ({ r }) => { const d = dirtyOf(r); return <>+${d.pay} (customer pays +${d.fee}) <Proposed /></> }
/* W-9.4: one job's pay split into base, add-ons, dirty-car extra and tip. Jobs older than the sample data use these figures */
const OLD_JOBS = { r1031: { id: 'r1031', when: 'Dec 1, 2–4 PM', car: 'Blue Honda Civic', payout: 39, service: 'exterior' }, r1033: { id: 'r1033', when: 'Dec 2, 10 AM–12 PM', car: 'Black Toyota RAV4', payout: 40, service: 'exterior' } }
const splitOf = (r) => { const adds = (r.adds || []).filter((x) => x.k !== 'dirty').reduce((a, x) => { const c = EXTRAS.find((e) => e.k === x.k) || {}; return a + (c.pay !== undefined ? c.pay : Math.round((x.amount || 0) / 2)) }, 0) + (/interior/i.test(r.addon || '') && !(r.adds || []).some((x) => x.k === 'interior') ? 12 : 0), dx = isDirty(r) ? dirtyOf(r).pay : 0, tip = (r.tip || 0) + (r.pretip || 0)
  return { base: Math.max(0, (r.payout || 0) - adds - dx), adds, dx, tip, wait: r.waitPay || 0 } }
const splitLine = (r) => { const x = splitOf(r); return [`Base $${x.base}`, x.adds ? `Add-on $${x.adds}` : '', x.dx ? `Dirty-car extra $${x.dx}` : '', `Tip $${x.tip}`].filter(Boolean).join(' · ') }
/* W-11.8, W-24.7, S-17.3, W-7.10: the guided camera used in the application: live viewfinder when the browser allows it, else the camera app, the library or a sample */
function GuidedCam({ id, facing = 'environment', tip, onShot }) {
  const v = useRef(null), [live, setLive] = useState(true), [ready, setReady] = useState(false)
  useEffect(() => { let stream, dead = false
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.isSecureContext) { setLive(false); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false })
      .then((st) => { if (dead) return st.getTracks().forEach((x) => x.stop()); stream = st; if (v.current) { v.current.srcObject = st; v.current.play().catch(() => {}) } setReady(true) })
      .catch(() => setLive(false))
    return () => { dead = true; stream && stream.getTracks().forEach((x) => x.stop()) } }, [])
  return <div className="stack gcam" style={{ '--g': '8px' }}>
    {live ? <div className={'viewfinder live' + (facing === 'user' ? '' : ' card')}><video ref={v} playsInline muted autoPlay className={facing === 'user' ? 'mirror' : ''} />{!ready && <span className="camwait">Opening the camera…</span>}<button type="button" className="shutter" aria-label="Take photo" disabled={!ready} onClick={() => onShot('live')} /></div>
      : <div className={'viewfinder' + (facing === 'user' ? ' face' : '')}>{facing === 'user' ? <Face id="w1" size={96} /> : <span className="gcam-art"><CarPhoto /></span>}</div>}
    {tip && <span className="small gcam-tip"><Camera size={16} />{tip}</span>}
    {!live && <span className="muted xs">The camera can’t open here. Pick a photo, open the camera app or use the sample.</span>}
    <div className="row wrap" style={{ '--g': '8px' }}><label className="btn line sm grow"><ImageIcon size={16} />Choose a photo<input id={id + '-lib'} type="file" accept="image/*" hidden onChange={() => onShot('file')} /></label><label className="btn line sm grow"><Camera size={16} />{live ? 'Camera app' : 'Open the camera'}<input id={id} type="file" accept="image/*" capture={facing} hidden onChange={() => onShot('file')} /></label></div>
    <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={() => onShot('sample')}>Sample: use a sample photo</button>
  </div>
}
/* ---- job mode, session and summary (18 Dec) ---- */
const LIVE = ['enroute', 'arrived', 'washing']
const SESS0 = Date.now() - 190 * 60000 /* sample: this session started 3 h 10 min ago */
const svcOf = (r) => [SERVICES[r.service].name, ...addsOf(r)]
const tipOf = (r) => (r.tip || 0) + (r.pretip || 0)
/* D27: the job the washer has open: one in progress first, then an accepted one */
const openJob = (s) => { const mine = s.requests.filter((r) => r.washerId === 'w1'); return mine.find((r) => LIVE.includes(r.status)) || mine.find((r) => r.status === 'matched') }
const sessOf = (s) => { const jobs = s.requests.filter((r) => r.washerId === 'w1' && ['done', 'paid'].includes(r.status) && /^Today/.test(r.when || '') && !(r.finReview && r.status !== 'paid')), min = Math.max(1, Math.round((Date.now() - (s.washer.sessAt || SESS0)) / 60000))
  return { total: jobs.reduce((a, r) => a + r.payout + tipOf(r), 0), jobs: jobs.length, online: (min >= 60 ? Math.floor(min / 60) + ' h ' : '') + (min % 60) + ' min' } }
const arriveBy = (r) => { const m = /(\d{1,2})(?::(\d\d))?\s*(AM|PM)?\s*[–-]\s*\d{1,2}(?::\d\d)?\s*(AM|PM)/i.exec(r.when || ''); return m ? `Arrive by ${m[1]}:${m[2] || '00'} ${(m[3] || m[4]).toUpperCase()}` : 'Arrive in the booked window' }
/* D27/D28: an accepted job stays open when the washer leaves its screen; this bar brings them back */
function JobBar() {
  const { s } = useStore(), r = openJob(s); if (!r) return null
  return <a id="job-bar" href={'#w-job-' + r.id} className="jobbar"><span className="jb-ic"><Navigation size={18} /></span><span className="grow"><b>Back to your job</b><span className="small">{first(r)} · {SERVICES[r.service].name} · {r.when}</span></span><ArrowRight size={18} /></a>
}
/* D27/D28: the current session: what was earned, pause, end, and exit without closing the job */
function SessionSheet({ open, onClose, job }) {
  const { s, set, toast } = useStore(), x = sessOf(s), r = openJob(s), live = !!r && LIVE.includes(r.status), w = s.washer
  const up = (patch) => set((p) => ({ washer: { ...p.washer, ...patch } }))
  return <Sheet open={open} onClose={onClose} title="Current session">
    <div className="stack center" style={{ '--g': '2px' }}><span className="muted small">Earned this session</span><span className="big" id="sess-total" style={{ fontSize: '2.6rem' }}>${x.total}</span></div>
    <div className="card flat"><KV rows={[['Time online', x.online], ['Jobs done', String(x.jobs)]]} /></div>
    {r && <span className="small" id="sess-job">{live ? 'Job in progress' : 'Accepted job'}: <b>{first(r)} · {SERVICES[r.service].name}</b>. It stays open until you finish it; leaving the screen does not close it.</span>}
    <label className="row between"><span><b style={{ display: 'block' }}>Pause new offers</b><span className="muted small">{w.paused ? 'No new offers reach you until you resume.' : 'Stay online for the job you have, with no new offers.'}</span></span><Switch on={!!w.paused} label="Pause new offers" onChange={(v) => { up({ paused: v }); toast(v ? 'New offers are paused. It doesn’t affect you.' : 'Offers are on again.') }} /></label>
    {job && <Btn kind="line" icon={Home} onClick={() => { onClose(); toast(r ? 'Your job stays open. Use “Back to your job” to return.' : 'Back to offers'); go('w-offers') }}>Exit to home</Btn>}
    <Btn kind="danger" disabled={live || !w.online} onClick={() => { up({ online: false, paused: false, sessAt: null }); onClose(); toast('Session ended. You’re offline.'); go('w-offers') }}>End session</Btn>
    {live ? <span className="muted xs">Finish the job in progress first. A session can’t end while a job is open.</span> : r ? <span className="muted xs">Your accepted job stays in My jobs after the session ends.</span> : null}
  </Sheet>
}
/* S-8.5: the minute a preferred washer has the offer alone starts when the offer first reaches them */
const PREF_AT = {}
/* W-12.7: what washers said about an address after earlier jobs (one sample line for the seeded address) */
const SAID = { '250 University Ave, Palo Alto': ['Easy access'] }
const saidFor = (s, r) => [...new Set([...s.requests.filter((x) => x.id !== r.id && x.address === r.address && (x.jobNotes || []).length).flatMap((x) => x.jobNotes), ...(SAID[r.address] || [])])]
const minsOf = (r) => (r.service === 'mobile' ? 150 : 30) + (levelFor(r) === 2 && r.service !== 'mobile' ? 15 : 0) + (careOf(r) ? 15 : 0)
const Offer = ({ r, big, onTaken }) => {
  const { s, set, req, toast } = useStore(), n = useTick(), left = 600 - (n % 600), p2 = !pilotOnly(s)
  const pass = (msg, miss) => { set((p) => ({ washer: { ...p.washer, passed: [...new Set([...(p.washer.passed || []), r.id])], ...(miss ? { missed: [...new Set([...(p.washer.missed || []), r.id])] } : {}) } })); toast(msg) }
  /* W-8.3: an unanswered offer closes on its own, with no penalty */
  React.useEffect(() => { if (n && n % 600 === 0) pass('This offer expired. It doesn’t affect you.', true) }, [n])
  const care = careOf(r), mins = minsOf(r), pref = preferredFor(s, r) === 'w1'
  /* S-8.5: live countdown of the minute the offer is the preferred washer's alone */
  const pAt = r.preferAt || PREF_AT[r.id] || (PREF_AT[r.id] = Date.now())
  React.useEffect(() => { if (pref && !r.preferAt) req(r.id, { preferAt: pAt }) }, [pref])
  const alone = pref ? Math.max(0, (s.setup.preferMin || 1) * 60 - 1 - Math.floor((Date.now() - pAt) / 1000)) : 0
  const dirty = isDirty(r), dx = dirtyOf(r).pay
  /* A25: what the guaranteed pay comes to per hour, from the estimated time */
  const rate = Math.round(r.payout / (mins / 60))
  /* S-7.7: an offer from outside the washer's areas is labelled, and declining it is not counted anywhere */
  const out = p2 && r.outside ? r.outside : 0, said = p2 ? saidFor(s, r) : []
  const accept = () => {
    /* W-8.4: someone else took it a moment earlier: the offer leaves the list at once */
    if (p2 && s.washer.simTaken && onTaken) { set((p) => ({ washer: { ...p.washer, simTaken: false, passed: [...new Set([...(p.washer.passed || []), r.id])] } })); return onTaken(r) }
    const flex = r.window === 'Flexible' || /flexible|any time/i.test(r.when || ''), fw = r.flexWin || '2–4 PM'
    req(r.id, { status: 'matched', washerId: 'w1', ...(flex ? { flexWin: fw } : {}) }, 'Marco accepted'); /* M-4.2 */ if (flex) req(r.id, {}, `Emailed the time: Marco comes ${fw}`); toast('Job accepted'); go('w-job-' + r.id) }
  return <div className={'card stack offer' + (big ? ' tint-sky' : '')} id={'offer-' + r.id} style={{ '--g': '12px' }}>
    <span className="row between wrap" style={{ '--g': '6px' }}><span className="eyebrow">{big ? 'New offer' : 'Offer'}</span>{(care || pref || out > 0) && <span className="row wrap" style={{ '--g': '6px' }}>{/* S-8.5 */}{pref && <Badge tone={alone ? 'mint' : ''}><span id="pref-badge">{alone ? <>{first(r)} asked for you · yours alone for <span className="num">{mmss(alone)}</span></> : <>{first(r)} asked for you · Open to other washers too</>}</span></Badge>}{out > 0 && <><Badge tone="warn">Outside your area · {out} miles</Badge><P2Tag /></>}{care && <Badge tone="warn">{care.label}</Badge>}</span>}</span>
    {/* the pay is the main figure: guaranteed, tips on top */}
    <div className="row offer-pay" style={{ '--g': '8px' }}><span className="big">${r.payout}</span><span className="muted">guaranteed{r.pretip ? ` + $${r.pretip} tip already added` : ''}</span></div>
    {/* E-32.9 (Phase 2): the team's busy-area bonus (setup.bonus) */}{p2 && s.setup.bonus && r.area === 'Palo Alto' && <span className="row wrap small" data-bonus={r.id} style={{ '--g': '6px' }}><Badge tone="mint">+${s.setup.bonus.amt} busy-area bonus</Badge><span className="muted">{s.setup.bonus.win} · paid on top by WashCarts</span><P2Tag /></span>}
    {/* A25 */}{r.payout > 0 && <span className="small" id={big ? 'offer-rate' : undefined}><b>about ${rate} an hour</b> <span className="muted">· ${r.payout} guaranteed for about {mins} min of work</span></span>}
    <span><b style={{ display: 'block' }}>{svcOf(r).join(' + ')}</b><span className="muted small">{out || 1.2} miles from you · about {mins >= 120 ? Math.round(mins / 60 * 2) / 2 + ' hours' : mins + ' min'}</span></span>
    {/* W-8.9: a very dirty car shows its extra pay as its own line; the amount is a proposal */}
    {dirty && <div className="card flat stack paylines" style={{ '--g': '4px' }}><span className="row between small"><span>Base pay</span><b className="num">${r.payout - dx}</b></span><span className="row between small wrap"><span>Dirty-car extra</span><b className="num"><DirtyVal r={r} /></b></span><span className="muted xs">The customer said the car is very dirty.</span></div>}
    <div className="lrows">
      <span className="lrow"><Car size={18} /><span className="grow"><b>{r.size}</b><span className="muted small">{[r.condition, needsPin(r) ? 'Inside cleaning: start PIN required' : ''].filter(Boolean).join('. ') || 'Outside only'}</span></span></span>
      <span className="lrow"><MapPin size={18} /><span className="grow"><b>{r.area}</b><span className="muted small">{r.parked} · exact address after you accept</span></span></span>
      <span className="lrow"><Clock size={18} /><span className="grow"><b>{r.when}</b><span className="muted small">Time window</span></span></span>
    </div>
    {/* W-12.7 */}{said.length > 0 && <span className="row wrap small" id="offer-said" style={{ '--g': '6px' }}><P2Tag /><span>Other washers said: {said.join(', ').toLowerCase()}</span></span>}
    {care && <span className="small muted">{care.steps.join(' ')}</span>}
    <span className="muted xs">Guaranteed pay for finishing the job. Tips come on top and are 100% yours.</span>
    {out > 0 && <span className="small" id="offer-outside">Declining this one doesn’t count.</span>}
    {big && <span className="small muted">{pref ? (alone ? `Only you see this offer for ${s.setup.preferMin || 1} min. Then it opens to other washers.` : 'The offer is open to other washers too now. Answer within 10 minutes.') : 'Answer within 10 minutes, then it goes to the next washer.'}</span>}
    <NetGuard note={false}><button type="button" className="btn offer-cta" onClick={accept}><span className="m">Accept</span><span className="tm num" aria-label="Time left to answer">{mmss(left)}</span></button>
    {/* W-8.2: declining has no consequence, so no rate or score is shown */}
    <Btn kind="ghost" onClick={() => pass('Declined. It goes to the next washer and doesn’t affect you.')}>Decline</Btn></NetGuard>
<button type="button" className="lnk xs" id={'sim-expire-' + r.id} style={{ alignSelf: 'start' }} onClick={() => pass('This offer expired. It doesn’t affect you.', true)}>Simulate: 10 minutes pass without an answer</button>
  </div>
}
/* A35 / S-9.7: a small issue on a finished job is offered to the washer who did it first, once. Optional: declining has no consequence */
const fixOf = (s, r) => { if (!r.rewashOf || r.status !== 'matching' || r.fixDeclined || (r.excluded || []).includes('w1')) return null; const o = s.requests.find((x) => x.id === r.rewashOf); return o && o.washerId === 'w1' ? o : null }
const fixWhat = (s, r) => { const i = (s.issues || []).find((x) => x.rewash === r.id) || (s.issues || []).find((x) => x.req === r.rewashOf && /re-?wash|spot|missed/i.test(x.kind)); return r.fixWhat || (i && i.note) || 'A spot was missed on the first wash.' }
function FixCard({ r, o }) {
  const { s, set, req, toast } = useStore()
  const decline = () => { set((p) => ({ washer: { ...p.washer, passed: [...new Set([...(p.washer.passed || []), r.id])] } })); req(r.id, { fixDeclined: true }, 'The washer who did the job passed on the fix visit: open to other washers'); toast('Declined. It goes to another washer and doesn’t affect you.') }
  return <div className="card stack offer fixcard" id={'fix-' + r.id} style={{ '--g': '12px' }}>
    <span className="row between wrap" style={{ '--g': '6px' }}><span className="eyebrow">Fix request</span><Badge>Optional</Badge></span>
    <span><b className="h2" style={{ display: 'block' }}>{first(r)} reported a small issue on a car you washed</b><span className="muted small">You are asked first, once. If you pass, it goes to another washer.</span></span>
    <div className="lrows">
      <span className="lrow"><RotateCcw size={18} /><span className="grow"><b>What to fix</b><span className="small" id="fix-what">{fixWhat(s, r)}</span></span></span>
      <span className="lrow"><Clock size={18} /><span className="grow"><b>{r.when}</b><span className="muted small">When · about 15 min</span></span></span>
      <span className="lrow"><Car size={18} /><span className="grow"><b>{r.car}</b><span className="muted small">{r.address} · the same place as your earlier job ({o.when})</span></span></span>
      <span className="lrow"><Wallet size={18} /><span className="grow"><b>Pay for this visit · ${r.payout} <Sample /></b><span className="muted small">The amount for a fix visit is confirmed to you separately. Your pay for the first job is never taken back.</span></span></span>
    </div>
    <span className="small" id="fix-optional"><b>This visit is optional.</b> Declining doesn’t affect you.</span>
    <NetGuard note={false}><Btn onClick={() => { req(r.id, { status: 'matched', washerId: 'w1', fixBy: 'w1', fixWhat: fixWhat(s, r) }, 'Marco accepted the fix visit (offered to the same washer first)'); toast('Fix visit accepted'); go('w-job-' + r.id) }}>Accept the fix visit</Btn>
    <Btn kind="ghost" onClick={decline}>Decline</Btn></NetGuard>
  </div>
}
/* sample requests the Prototype card on Offers can add */
const FIX_SAMPLE = (o) => ({ ...o, id: o.id + 'f', rewashOf: o.id, fixWhat: 'Water spots on the rear bumper. The customer added a photo.', price: 'Free re-wash', status: 'matching', washerId: null, when: 'Tomorrow, 8–10 AM', startAt: undefined, since: Date.now(), ago: 'Just now', before: 0, after: 0, rating: undefined, tip: undefined, paidAt: undefined, log: [[`Free fix visit for ${o.id}: offered to the same washer first`, 'Just now']] })
const OUT_SAMPLE = () => ({ id: 'r1090', customer: 'Priya Nair', phone: '(408) 555-0166', service: 'exterior', size: 'Sedan', car: 'Silver Toyota Camry', plate: '9PQR456', condition: 'Light dust, just needs a refresh', parked: 'Home driveway or garage', address: '415 Mathilda Ave, Sunnyvale', note: '', when: 'Tomorrow, 12–2 PM', area: 'Sunnyvale', outside: 14, price: 50, payout: 40, status: 'matching', washerId: null, ago: 'Just now', since: Date.now(), before: 0, after: 0, log: [['Request received', 'Just now']] })
const NEAR = [['Quick Exterior Wash', 'Menlo Park · Tomorrow, 2–4 PM · 2.1 miles', 40], ['Quick Exterior Wash + Quick interior', 'Palo Alto · Sat, Dec 19, 10 AM–12 PM · 0.8 miles', 62], ['Quick Exterior Wash', 'Palo Alto · Sat, Dec 19, 2–4 PM · 1.6 miles', 50]]
export function Offers() {
  const { s, set, req, toast } = useStore(), [loc, setLoc] = useState(false), [sess, setSess] = useState(false), w = s.washer, hold = holdOf(s), p2 = !pilotOnly(s)
  const [taken, setTaken] = useState(null), [keep, setKeep] = useState(false)
  const me = { ...(s.washers.find((x) => x.id === 'w1') || {}), ...s.washer, id: 'w1', kind: 'Individual washer', online: true, hold: false }
  const waiting = s.requests.filter((r) => r.status === 'matching'), passed = s.washer.passed || []
  /* W-7.5 services the washer takes, W-7.2 maximum distance (sample offers are 1.2 miles away) */
  const fits = (r) => !(w.noInterior && opensCar(r)) && (r.outside ? p2 : (w.maxMiles || 10) >= 1.2)
  /* S-7.7: an outside-area offer still reaches the washer, with its label */
  const no = (r) => [...whyNot(s, r, me).filter((x) => !(r.outside && /^Not in /.test(x))), /* S-7.8 (Phase 2): no offer for a job back to back with an accepted one at another address */ ...(p2 && nearFor(s, r, me) ? [TRAVEL_NO] : [])]
  const fixes = waiting.filter((r) => fixOf(s, r) && !passed.includes(r.id))
  const offers = waiting.filter((r) => fits(r) && !no(r).length && !passed.includes(r.id) && !fixOf(s, r) && !(r.rewashOf && r.fixDeclined && passed.includes(r.id))), held = waiting.filter((r) => !r.outside && no(r).length && !(r.excluded || []).includes('w1') && !no(r).some((x) => /asked not|Doesn’t do/.test(x)))
  const goOnline = (v) => { set((p) => ({ washer: { ...p.washer, online: v, ...(v ? { locOk: true, sessAt: p.washer.online ? p.washer.sessAt : Date.now() } : { paused: false }) } })); if (!v && offers.length) toast(`You’re offline. ${offers.length} open offer${offers.length > 1 ? 's go' : ' goes'} to other washers.`) }
  /* W-7.9: no vacation mode. Going offline with an accepted job ahead asks what happens to that job */
  const ahead = s.requests.find((r) => r.washerId === 'w1' && r.status === 'matched')
  const flip = (v) => { if (v && !w.locOk) return setLoc(true); goOnline(v); if (!v && p2 && ahead) setKeep(true) }
  const has = (id) => s.requests.some((r) => r.id === id), done = s.requests.find((r) => r.id === 'r1039')
  const sample = (id, make) => (v) => set((p) => v ? { requests: [make(), ...p.requests.filter((r) => r.id !== id)], washer: { ...p.washer, passed: (p.washer.passed || []).filter((x) => x !== id) } } : { requests: p.requests.filter((r) => r.id !== id) })
  const near = [...offers.filter((r) => !taken || r.id !== taken.id).slice(0, 3).map((r) => [svcOf(r).join(' + '), `${r.area} · ${r.when} · ${r.outside || 1.2} miles`, r.payout, r.id]), ...NEAR].slice(0, Math.max(2, Math.min(3, offers.length)))
  return <Page w="1160px" title="Offers" actions={<><Btn kind="sm line" icon={Clock} aria-label="Current session" onClick={() => setSess(true)}>Session</Btn><NetGuard note={false}><label className="row small"><b>{s.washer.online ? 'Online' : 'Offline'}</b><Switch on={s.washer.online} label="Available for offers" onChange={flip} /></label></NetGuard></>}>
    <div className="cols2 wide-l"><div className="stack">
    <JobBar />
    {/* S-26.6: going online and answering an offer need the network */}
    <NetNote id="net-line" />
    <LicenseNotice />
    {/* S-10.6 (Phase 2): two cars in the same garage, offered back to back by the team (s.batchOffer) */}
    {p2 && s.batchOffer && s.batchOffer.washerId === 'w1' && s.batchOffer.answer !== 'left' && <div className="card stack" id="batch-offer" style={{ '--g': '8px' }}><span className="row between wrap"><span className="eyebrow">Batch · {s.batchOffer.cars || 2} cars, same garage</span><P2Tag /></span><span><b style={{ display: 'block' }}>{s.batchOffer.place}</b><span className="muted small">One trip, {s.batchOffer.cars || 2} washes back to back. Each wash keeps its own pay.</span></span>
      {s.batchOffer.answer === 'taken' ? <span className="small"><Badge tone="ok">You took both</Badge> The team confirms the times.</span> : <div className="row wrap"><Btn kind="sm" onClick={() => { set((p) => ({ batchOffer: { ...p.batchOffer, answer: 'taken' } })); toast('You took both. The team confirms the times.') }}>Take both</Btn><Btn kind="sm ghost" onClick={() => { set((p) => ({ batchOffer: { ...p.batchOffer, answer: 'left' } })); toast('Left. It doesn’t affect you.') }}>Leave the batch</Btn></div>}</div>}
    {/* S-26.5 */}{!w.push && !hold && !w.closing && <div className="banner warn"><BellRing size={18} /><span>Notifications are off, so you only hear about offers by text. <a className="lnk" href="#w-profile">Turn them on in your profile</a></span></div>}
    {w.closing ? <Empty icon={AlertTriangle} title="Account closing requested" sub="New offers have stopped. Money you earned is still paid, and your final payout and tax documents stay available."><Btn kind="line" to="w-profile">Open your profile</Btn></Empty>
      /* W-24.10: no offers while the account is on hold */
      : hold ? <Empty icon={AlertTriangle} title="Your account is on hold" sub="Offers are hidden while your account is on hold. Earnings, tax documents and support stay available."><Btn kind="line" to="w-profile">See the reason and ask for a review</Btn></Empty>
      : s.washer.suspended ? <Empty icon={AlertTriangle} title="Your account is paused" sub={(s.washer.suspendReason || 'We’re reviewing a report about a job.') + ' You get no offers until the review is done.'}><Btn kind="line" onClick={() => toast('Sent. A person on our team reviews it and texts you.')}>Ask for a review</Btn></Empty> : s.washer.licExpired ? <Empty icon={AlertTriangle} title="Offers are paused" sub="Add your new driver’s license to get offers again." /> : !s.washer.online ? <Empty icon={Bell} title="You’re offline" sub="Go online to get offers by text and here. Going online needs your location." />
      /* session: offers paused by the washer, with no consequence */
      : w.paused ? <Empty icon={Bell} title="New offers are paused" sub="You stay online for the job you have. Pausing doesn’t affect you."><Btn kind="line" onClick={() => { set((p) => ({ washer: { ...p.washer, paused: false } })); toast('Offers are on again.') }}>Resume offers</Btn></Empty>
      : offers.length || fixes.length ? <>{/* A35 */}{fixes.map((r) => <FixCard key={r.id} r={r} o={fixOf(s, r)} />)}{offers.map((r, k) => <Offer key={r.id} r={r} big={k === 0} onTaken={setTaken} />)}</> : <Empty icon={Bell} title="No offers right now" sub="We text you the moment a job comes up in your areas. The pay on each offer is guaranteed, and tips come on top." />}
      {/* W-8.3: offers that ran out unanswered stay visible, with no consequence */}{(w.missed || []).some((id) => s.requests.some((x) => x.id === id)) && <div className="card flat stack" id="missed-offers" style={{ '--g': '6px' }}><b className="small">Missed offers</b>{w.missed.map((id) => { const m = s.requests.find((x) => x.id === id); return m ? <span key={id} className="muted small">{SERVICES[m.service].name} · {m.when} · {m.area}: not answered within 10 minutes, so it went to the next washer</span> : null })}<span className="muted xs">A missed offer doesn’t affect you.</span></div>}
{s.washer.online && !w.paused && !hold && !w.closing && !s.washer.licExpired && held.length > 0 && <div className="card flat stack" style={{ '--g': '6px' }}><b className="small">{held.length} job{held.length > 1 ? 's' : ''} nearby you can’t take yet</b>{held.map((r) => <span key={r.id} className="muted small">{SERVICES[r.service].name} in {r.area}: {no(r).join(', ').toLowerCase()}</span>)}<a className="lnk small" href="#w-profile">See your kit level and badges</a></div>}
    {/* samples for the cards that need a second party: a fix request, a taken offer, an outside-area offer */}
    <div className="card flat stack" id="offers-proto" style={{ '--g': '10px' }}><span className="eyebrow">Prototype</span>
      <label className="row between small"><b>Sample: a customer reports a small issue (fix request)</b><Switch on={has('r1039f')} label="Sample: fix request" onChange={(v) => done ? sample('r1039f', () => FIX_SAMPLE(done))(v) : toast('The sample job is not in this data')} /></label>
      {p2 && <label className="row between small"><span className="row wrap" style={{ '--g': '6px' }}><b>Sample: another washer takes the offer first</b><P2Tag /></span><Switch on={!!w.simTaken} label="Sample: another washer takes the offer first" onChange={(v) => set((p) => ({ washer: { ...p.washer, simTaken: v } }))} /></label>}
      {p2 && <label className="row between small"><span className="row wrap" style={{ '--g': '6px' }}><b>Sample: an offer from outside your area</b><P2Tag /></span><Switch on={has('r1090')} label="Sample: an offer from outside your area" onChange={sample('r1090', OUT_SAMPLE)} /></label>}</div>
    </div><aside className="stack only-w"><MapArt pins={[[92, 168], [300, 60], [340, 180]]} />
      <div className="card flat stack" style={{ '--g': '8px' }}><b>How offers work</b><span className="small muted">The pay on each offer is guaranteed for finishing the job. Tips come on top and are 100% yours.</span><span className="small muted">An offer rises every few minutes until someone accepts it, up to a cap.</span><span className="small muted">Declining an offer, or letting it expire, does not count against you.</span><span className="small muted">If a customer asked for you, the offer is yours alone for {s.setup.preferMin || 1} min first.</span></div></aside></div>
    {/* W-26.4: going online needs the location permission */}
    <Sheet net open={loc} onClose={() => setLoc(false)} title="Location is needed to go online"><p className="muted small">We use your location only while you are online: to send you jobs inside your maximum distance and to check arrival and finish at the address. Without it you can’t go online.</p><p className="muted small">Inside a job you can still mark your arrival by hand.</p>
      <Btn icon={MapPin} onClick={() => { setLoc(false); goOnline(true); toast('Location allowed. You’re online.') }}>Allow location and go online</Btn><Btn kind="ghost" onClick={() => { setLoc(false); toast('You stay offline until location is allowed.') }}>Not now</Btn></Sheet>
    {/* W-8.4: the offer was taken a moment earlier */}
    <Sheet open={!!taken} onClose={() => setTaken(null)} title="This job was taken"><span className="row wrap" style={{ '--g': '6px' }}><P2Tag /></span><p className="small">Another washer accepted it a moment before you. It doesn’t affect you, and it’s gone from your list.</p>
      <span className="eyebrow">Offers near you</span>
      <div className="list" id="near-offers">{near.map(([t, sub, pay, id], k) => <Row key={k} icon={Car} title={t} sub={sub} right={<span className="row" style={{ '--g': '6px' }}>{!id && <Sample />}<b className="num">${pay}</b></span>} />)}</div>
      <Btn onClick={() => setTaken(null)}>Back to offers</Btn></Sheet>
    {/* W-7.9 */}
    {ahead && <Sheet net open={keep} onClose={() => setKeep(false)} title={`You still have a job ${dayOf(ahead)}${startOf(ahead) ? ' at ' + startOf(ahead) : ''}`}><span className="row wrap" style={{ '--g': '6px' }}><P2Tag later /></span>
      <p className="small">You’re offline, so no new offers reach you. Your accepted job stays yours: <b>{first(ahead)} · {SERVICES[ahead.service].name} · {ahead.when}</b>.</p>
      <Btn onClick={() => { setKeep(false); toast('Kept. The job stays in My jobs.') }}>Keep it</Btn>
      {hoursUntil(ahead) >= 3 ? <Btn kind="danger" onClick={() => { req(ahead.id, { status: 'matching', washerId: null, droppedBy: 'w1', since: Date.now(), excluded: [...(ahead.excluded || []), 'w1'] }, 'Washer went offline and dropped the job more than 3 hours before the start: re-opened for matching'); setKeep(false); toast(`Dropped. ${first(ahead)} is being re-matched with another washer.`) }}>Drop it</Btn>
        : <span className="muted small">Less than 3 hours to the start, so it can’t be dropped here. Can’t make it? <a className="lnk" href="#help">Contact the team</a>.</span>}</Sheet>}
    <SessionSheet open={sess} onClose={() => setSess(false)} />
  </Page>
}
export function Jobs() {
  const { s, set, req, toast } = useStore(), [tab, setTab] = useState('Upcoming'), p2 = !pilotOnly(s)
  const [rec, setRec] = useState(null), [idc, setIdc] = useState('')
  const mine = s.requests.filter((r) => r.washerId === 'w1')
  const list = mine.filter((r) => tab === 'Upcoming' ? ['matched', 'enroute', 'arrived', 'washing'].includes(r.status) : ['done', 'paid'].includes(r.status))
  /* S-17.3: a selfie is asked before a random job, at least 2 hours ahead (here: the next accepted job) */
  const next = mine.find((r) => r.status === 'matched'), ask = p2 && next && s.washer.idOk !== next.id && !next.idFail
  const noMatch = () => { req(next.id, { idFail: true }, 'Identity check before the job did not match: the job cannot start, the team is calling the washer'); set((p) => ({ issues: [newIssue(next, 'Identity check failed', `The selfie before the ${startOf(next) || ''} job did not match the profile photo. The job cannot start. Call the washer.`), ...p.issues] })); setIdc('fail') }
  const R = rec && s.requests.find((x) => x.id === rec)
  return <Page w="1160px" title="My jobs">
    <JobBar />
    <Chips options={['Upcoming', 'Done']} value={tab} onChange={setTab} />
    {tab === 'Upcoming' && ask && <div className="card stack idcheck" id="id-check" style={{ '--g': '8px' }}><span className="row top" style={{ '--g': '10px' }}><UserCheck size={20} /><span className="grow"><b style={{ display: 'block' }}>Quick identity check before your {startOf(next) ? startOf(next) + ' ' : ''}job</b><span className="muted small">A selfie, compared with your profile photo. It takes a few seconds and is asked at least 2 hours before the job.</span></span><P2Tag /></span><Btn kind="sm" style={{ alignSelf: 'start' }} onClick={() => setIdc('shoot')}>Take the selfie</Btn></div>}
    {tab === 'Upcoming' && p2 && next && next.idFail && <div className="banner bad" id="id-fail"><AlertTriangle size={18} /><span><b>No match: this job can’t start.</b> Our team is calling you. <P2Tag /></span></div>}
    <div className={list.length ? 'grid' : 'stack'} style={{ '--g': '10px', '--min': '340px' }}>{list.length ? list.map((r) => { const body = <><span className="ic"><Car size={19} /></span><span className="grow"><b style={{ display: 'block' }}>{SERVICES[r.service].name}</b><span className="muted small">{r.when} · {r.car} · {r.area}</span>{/* S-7.8 (Phase 2) */}{p2 && tab === 'Upcoming' && winOf(r) && <span className="muted xs travelgap" style={{ display: 'block' }}>Travel · 30 min kept free before and after: no back-to-back job at another address</span>}</span>{r.finReview && r.status !== 'paid' ? <Badge tone="warn">Under review</Badge> : <b className="num">${r.payout}</b>}</>
      /* W-13.4: a finished job opens its record */
      return tab === 'Done' && p2 ? <button key={r.id} type="button" className="card tap row jobrec" onClick={() => setRec(r.id)}>{body}</button> : <a key={r.id} href={'#w-job-' + r.id} className="card tap row">{body}</a> }) : <Empty icon={Car} title="No jobs here" sub="Accepted offers show up here."><Btn to="w-offers">See offers</Btn></Empty>}</div>
    {tab === 'Done' && list.length > 0 && <Phase2 block><span className="muted small">Tap a job for its record: date, service, payout, the rating you received and the photos.</span></Phase2>}
    <Sheet open={!!R} onClose={() => setRec(null)} title="Job record">{R && <>
      <KV rows={[['Date', R.when], ['Service', svcOf(R).join(' + ')], ['Car', R.car], ['Payout', '$' + R.payout + (tipOf(R) ? ` + $${tipOf(R)} tip` : '')], ['Rating received', R.rating ? <span id="rec-rating" className="row" style={{ '--g': '2px' }}>{[1, 2, 3, 4, 5].map((k) => <Star key={k} size={16} fill={k <= R.rating ? 'currentColor' : 'none'} />)}<span className="small" style={{ marginLeft: 6 }}>{R.rating} of 5</span></span> : 'Not rated yet']]} />
      <span className="muted xs">Ratings are shown without the customer’s name.</span>
      <SidePairs r={R} id="rec-photos" />
      <Btn kind="line" to={'w-job-' + R.id}>Open the job summary</Btn></>}</Sheet>
    <Sheet open={!!idc} onClose={() => setIdc('')} title={idc === 'ok' ? 'It’s you' : idc === 'fail' ? 'No match' : 'Quick identity check'}>
      {idc === 'shoot' && <><GuidedCam id="id-selfie" facing="user" tip="Face the camera. No hat or sunglasses." onShot={() => { set((p) => ({ washer: { ...p.washer, idOk: next.id } })); setIdc('ok') }} /><button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={noMatch}>Sample: the selfie doesn’t match</button></>}
      {idc === 'ok' && <><div className="banner ok"><Check size={18} /><span><b>It’s you.</b> Thanks. Your job is ready to start.</span></div><Btn onClick={() => setIdc('')}>Done</Btn></>}
      {idc === 'fail' && <><div className="banner bad"><AlertTriangle size={18} /><span><b>No match: this job can’t start.</b> Our team is calling you.</span></div><span className="muted small">A person on the team checks it with you. Nothing is decided automatically.</span><Btn kind="line" icon={LifeBuoy} to="help">Contact the team</Btn></>}</Sheet>
  </Page>
}
/* D28: the wash is a timed step guide. Each step: [title, instruction, minutes] */
const CHECK = [['Wheels first, with the wheel mitt', 'Spray the wheels and scrub them. Wheel tools stay on wheels.', 4], ['Soap and squeegee the first half, top down', 'Roof, glass, then panels. One section at a time.', 6], ['Windows and mirrors', 'Glass towel on that half. No streaks.', 4], ['Do the other half', 'Same order on the back half: soap, lather, squeegee from the top down.', 6], ['Dry with microfiber', 'Clean, dry towels. Check door handles, mirrors and the lower panels.', 5], ['Tire shine', 'Wipe the tires with the wheel towel, then apply tire shine.', 3]]
const SPEED = 30 /* sample speed: one second on screen is 30 seconds of the job */
/* S-11.4: interior work starts and ends with a message to the customer */
const ASK = 'Ask customer to unlock', TELL = 'Tell customer the car is locked again'
const INSIDE = [[ASK, 'We message the customer. Wait until the car is open.', 2], ['Vacuum the seats, floor and mats', 'Front to back. Lift the mats and do under them.', 8], ['Wipe the dash, console and inside windows', 'Damp microfiber first, then a dry one.', 6], [TELL, 'Close every door. We message the customer.', 1]]
/* the unlock message goes out when its step is reached, the locked-again message when its step is passed */
function StepMsgs({ r, steps, at }) {
  const { req, toast } = useStore(), ia = steps.findIndex((x) => x[0] === ASK), ib = steps.findIndex((x) => x[0] === TELL), a = ia >= 0 && at >= ia, b = ib >= 0 && at > ib
  React.useEffect(() => { if (a && !r.unlockAsked) { req(r.id, { unlockAsked: true }, 'Washer asked the customer to unlock the car for the inside'); toast(first(r) + ' was asked to unlock the car') } }, [a])
  React.useEffect(() => { if (b && !r.insideDone) { req(r.id, { insideDone: true }, 'Inside done; customer told the car is locked again'); toast(first(r) + ' was told the car is locked again') } }, [b])
  return null
}
/* D28: the current step large with its time left, the next one small; a step moves on by itself when its time runs out */
function WashGuide({ r, steps, at, hold }) {
  const { req } = useStore(), cur = steps[at], next = steps[at + 1], [left, setLeft] = useState(cur[2] * 60)
  const goTo = (n) => req(r.id, { step: Math.max(0, n) }, n >= steps.length ? 'Wash steps finished' : undefined)
  React.useEffect(() => { if (hold) return; const t = setInterval(() => setLeft((x) => x - SPEED), 1000); return () => clearInterval(t) }, [hold])
  React.useEffect(() => { if (left <= 0) goTo(at + 1) }, [left])
  const all = steps.reduce((a, x) => a + x[2] * 60, 0), rest = Math.max(0, left) + steps.slice(at + 1).reduce((a, x) => a + x[2] * 60, 0)
  return <>
    <div className="stack" style={{ '--g': '8px' }}><div className="row between"><span className="eyebrow" id="wash-count">Step {at + 1} of {steps.length}</span><span className="muted small">about {Math.max(1, Math.ceil(rest / 60))} min left</span></div>
      <div className="wbar" role="progressbar" aria-label="Wash progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((1 - rest / all) * 100)}><i style={{ width: (1 - rest / all) * 100 + '%' }} /></div></div>
    <div className="card tint-mint stack washnow" id="wash-step" style={{ '--g': '10px' }}><h2 className="h1">{cur[0]}</h2><span>{cur[1]}</span>
      {(cur[0] === ASK || cur[0] === TELL) && <span className="small">Sends {first(r)} a message.</span>}
      <span className="small" id="wash-left">{hold ? 'The timer is paused while the job waits.' : <>Moves on by itself in <b className="num">{mmss(Math.max(0, left))}</b> · sample speed</>}</span></div>
    <div className="lrows"><span className="lrow"><SkipForward size={18} /><span className="grow" id="wash-next">{next ? <><b>Next: {next[0][0].toLowerCase() + next[0].slice(1)}</b><span className="muted small">about {next[2]} min</span></> : <><b>Next: the after photos</b><span className="muted small">Same four sides as before</span></>}</span></span></div>
    <div className="row stickycta"><Btn kind="line" disabled={at === 0} onClick={() => goTo(at - 1)}>Back</Btn><Btn className="grow" onClick={() => goTo(at + 1)}>{next ? 'Next step' : 'Finish the steps'}</Btn></div>
  </>
}
/* what each "Something is wrong" reason needs from the washer */
const PROBS = { 'I can’t find the car': { k: 'find', photo: true, say: 'Take a photo of the spot where the car should be. A 10-minute wait starts and the team calls the customer.' }, 'Car is parked on the street': { k: 'street', photo: true, say: 'Don’t start. Add a photo. We ask the customer to move the car to a private spot or to reschedule.' }, 'Property management stopped the wash': { k: 'pm', note: true, say: 'Don’t argue. Stop, write what you were told, and add a photo if you can. The job is paused and the team is alerted.' }, 'Customer isn’t unlocking the car': { k: 'unlock', say: 'A 10-minute wait starts. We call the customer, then text them. If the car stays locked you do the exterior only.' }, /* K59 */ 'I’m running late': { k: 'late', say: 'Over 15 minutes late: {c} gets a text with your new arrival time.' } }
/* W-11.5, W-11.6, W-11.7, S-11.9: what the washer sees while a job is waiting or paused */
function JobHold({ r }) {
  const { s, req, set, toast } = useStore(); useTick()
  const w = r.wait, c = first(r), mins = s.setup.waitMin || 10
  const left = w ? (w.over ? 0 : Math.max(0, mins * 60 - Math.floor((Date.now() - w.at) / 1000))) : 0, over = !!w && left === 0, gone = w ? Math.floor((Date.now() - w.at) / 1000) : 0
  const clear = (log, t) => { req(r.id, { hold: false, wait: null }, log); toast(t) }
  /* S-15.8 / K57: car or customer not there after the wait: the washer closes the visit, the customer is not charged, the team adds the trip payment */
  const closeVisit = () => { req(r.id, { status: 'cancelled', carNoShow: true, hold: false, wait: null, closedAt: Date.now(), cancelNote: 'Closed: car or customer not there · customer not charged' }, `Visit closed by the washer after the ${mins}-minute wait: car or customer not there. Customer not charged`)
    set((p) => ({ issues: [{ ...newIssue(r, 'No-show: visit closed', `The washer waited ${mins} minutes at ${r.address}; the car or the customer was not there. Visit closed, customer not charged. Add the trip payment.`), who: r.customer, carNoShow: true }, ...p.issues] })); toast('Visit closed. It doesn’t count against you.') }
  /* S-11.9: exterior only; the interior add-on leaves the customer's price, the waiting pay is a proposal */
  const extOnly = () => { const off = typeof r.price === 'number' && !r.priceWas ? (/interior/i.test(r.addon || '') ? 20 : /window/i.test(r.addon || '') ? 10 : 0) : 0
    req(r.id, { extOnly: true, wait: null, waitPay: PROP.waitPay, ...(off ? { priceWas: r.price, price: r.price - off } : {}) }, `Customer did not unlock within the wait: exterior only${off ? `; interior add-on removed from the customer’s price (−$${off})` : ''}; waiting pay $${PROP.waitPay} proposed, paid by WashCarts`); toast('Exterior only. The interior steps are removed.') }
  const timer = w && <span className="row" style={{ '--g': '12px' }}><div className="ring" style={{ '--p': (left / (mins * 6)) + '%' }}><span>{mmss(left)}</span></div><span className="small"><b style={{ display: 'block' }}>{over ? 'The wait is over' : `${mins}-minute wait`}</b><span className="muted">{over ? 'Thanks for waiting.' : 'Stay near the address.'}</span></span></span>
  const skip = w && !over && <button type="button" className="btn sm ghost" onClick={() => req(r.id, { wait: { ...w, over: true } })}>Sample: end the wait now</button>
  if (r.hold === 'Car not found') return <div className="card stack holdcard" style={{ '--g': '10px' }}><b>You can’t find the car</b>{timer}
    <span className="small">The team has been alerted and will call {c}. Your photo of the spot is saved.</span>
    {over && <span className="small" id="noshow-say">Still no car and no answer? Close the visit. {c} is not charged and it doesn’t count against you.</span>}
    <span className="row wrap" style={{ '--g': '8px' }}>{over && <Btn kind="sm" onClick={closeVisit}>Close this visit</Btn>}<Btn kind="sm line" onClick={() => clear('Washer found the car', 'Good. Carry on with the job.')}>I found the car</Btn>{skip}</span></div>
  if (r.hold === 'Parked on the street') return <div className="card stack holdcard" style={{ '--g': '10px' }}><b>Don’t start: the car is on the street</b>
    <span className="small">We asked {c} to move the car to a private spot (driveway, garage or lot) or to reschedule. Your photo is saved.</span>
    <div className="banner"><span>The team reviews what happens next. Your trip is recorded.</span></div>
    <Btn kind="sm line" style={{ alignSelf: 'start' }} onClick={() => clear('Washer: the car is off the street now', 'Good. Carry on with the job.')}>The car is off the street now</Btn></div>
  if (r.hold === 'Property management stopped the wash') return <div className="card stack holdcard" style={{ '--g': '10px' }}><b>Job paused: property management stopped the wash</b>
    <span className="small">The team has been alerted and will talk to {c} and the property. Don’t argue and don’t carry on. We text you what happens next.</span>
    <div className="banner"><span>The team reviews what happens next. Your trip is recorded.</span></div></div>
  if (w && w.k === 'unlock') return <div className="card stack holdcard" style={{ '--g': '10px' }}><b>{c} isn’t unlocking the car</b>{timer}
    <span className="small">We’re calling the customer now.</span>{(gone >= 20 || over) && <span className="small">We texted the customer.</span>}
    {over && <span className="small" id="wait-pay"><b>Continue with the exterior only.</b> Don’t open the car. Waiting pay · ${PROP.waitPay} <Proposed /> · paid by WashCarts, not the customer.</span>}
    <span className="row wrap" style={{ '--g': '8px' }}>{over && <Btn kind="sm" onClick={extOnly}>Continue with the exterior only</Btn>}<Btn kind="sm line" onClick={() => { req(r.id, { wait: null }, 'Customer unlocked the car'); toast('Good. Ask for the start PIN.') }}>{c} unlocked the car</Btn>{skip}</span></div>
  return null
}
/* W-11.10: no connection (a closed garage): photos wait on the phone, the job can still be closed, and they upload when the connection is back */
function OfflineStrip({ r }) {
  const { s } = useStore(), off = !!((s.flags && s.flags.offline) || s.washer.offline), n = (r.before || 0) + (r.after || 0) + (r.pics || []).length + (r.keyUp ? 1 : 0) + (r.keyBack ? 1 : 0)
  const was = useRef(off), held = useRef(0), [up, setUp] = useState(null)
  useEffect(() => { if (off) held.current = n }, [off, n])
  useEffect(() => { if (was.current && !off && held.current > 0) setUp(0); was.current = off }, [off])
  useEffect(() => { if (typeof up !== 'number') return; const t = setTimeout(() => setUp(up + 1 >= held.current ? 'done' : up + 1), 900); return () => clearTimeout(t) }, [up])
  if (pilotOnly(s)) return null
  /* the Shell's strip already says "No connection" when the whole app is offline: here only what it means for the photos */
  if (off) return <div className="banner warn netstrip" id="net-strip"><WifiOff size={18} /><span>{!isOffline(s) && <><b>No connection.</b> </>}{n ? `${n} photo${n === 1 ? ' is' : 's are'} saved on your phone.` : 'Photos you take are saved on your phone.'} You can finish and close the job; they upload when you are back online. <P2Tag /></span></div>
  if (typeof up === 'number') return <div className="banner netstrip" id="net-strip"><Upload size={18} /><span>Uploading {up + 1} of {held.current}… <P2Tag /></span></div>
  if (up === 'done') return <div className="banner ok netstrip" id="net-strip"><Check size={18} /><span>All photos sent <P2Tag /></span></div>
  return null
}
/* accepted screen: label left, value right; empty rows are left out */
const ARow = ({ k, v, id }) => v ? <span className="arow" id={id}><span className="muted">{k}</span><b>{v}</b></span> : null
const dayOf = (r) => { const d = (r.when || '').split(',')[0].trim(); return /^(today|tomorrow)$/i.test(d) ? d.toLowerCase() : d || 'this job' }
export function Job({ id }) {
  const { s, req, set, toast } = useStore(), p2 = !pilotOnly(s)
  const r = s.requests.find((x) => x.id === id)
  const [farA, setFarA] = useState(''), [notes, setNotes] = useState([])
  /* W-23.3: job mode can force the high-contrast light theme while a job is in progress */
  const hc = p2 && !!s.washer.hc && !!r && r.washerId === 'w1' && LIVE.includes(r.status)
  useEffect(() => { if (!hc) return; const el = document.documentElement, was = el.getAttribute('data-theme'); el.setAttribute('data-theme', 'light'); el.classList.add('hc'); return () => { if (was) el.setAttribute('data-theme', was); else el.removeAttribute('data-theme'); el.classList.remove('hc') } }, [hc])
  const [sess, setSess] = useState(false), [drop, setDrop] = useState(false), [safe, setSafe] = useState(false), [nav, setNav] = useState(false)
  const [prob, setProb] = useState(false), [why, setWhy] = useState(''), [pin, setPin] = useState(''), [pinErr, setPinErr] = useState('')
  const [shots, setShots] = useState(0), [pnote, setPnote] = useState(''), [fin, setFin] = useState(false), [far, setFar] = useState(false), [chat, setChat] = useState(false), [call, setCall] = useState(false), [msg, setMsg] = useState('')
  if (!r) return <NotFound />
  if (r.washerId !== 'w1' && ['matching', 'matched', 'enroute', 'arrived', 'washing'].includes(r.status)) return <Page narrow back="w-jobs" title="This job was reassigned"><Empty icon={Car} title={r.droppedBy === 'w1' ? 'You dropped this job' : 'The customer asked for a different washer'} sub={r.droppedBy === 'w1' ? 'The customer is being re-matched with another washer.' : 'It doesn’t count against you, and your rating isn’t affected. New offers keep coming.'}><Btn to="w-offers">See offers</Btn></Empty></Page>
  /* S-15.8: the visit was closed because the car or the customer was not there */
  if (r.status === 'cancelled') return <Page narrow back="w-jobs" title={r.carNoShow ? 'Visit closed' : 'This job was cancelled'}>{r.carNoShow ? <><Empty icon={Car} title="Visit closed." sub="It doesn’t count against you. A trip payment is added by the team." />
    <div className="card" id="noshow-card"><KV rows={[['Why', 'The car or the customer was not there after the wait'], ['Customer', 'Not charged'], ['Trip payment', r.tripPay ? `$${r.tripPay} added by the team` : <>{PROP.tripPct}% of the job pay (${Math.round(r.payout * PROP.tripPct / 100)}) <Proposed /> · added by the team</>], ['Your record', 'Not counted against you']]} /></div></>
    : <Empty icon={Car} title="This job was cancelled" sub="It doesn’t count against you. New offers keep coming." />}<Btn to="w-offers">See offers</Btn></Page>
  /* S-11.9: after an unanswered unlock wait the job is exterior only. S-11.12: a key may be handed over only with the customer's consent on record */
  const cust = first(r), inside = opensCar(r) && !r.extOnly, key = !!r.keyConsent || r.access === 'key'
  /* S-32.5: interior work cannot start without the customer's PIN */
  const lock = needsPin(r) && !r.pinOk && !r.extOnly
  const start = () => { if (lock) { if (pin !== r.pin) return setPinErr(`That PIN doesn’t match. Ask ${cust} again, or message the team.`); req(r.id, { status: 'washing', pinOk: true }, 'PIN checked, wash started; customer told: ready for the inside') } else req(r.id, { status: 'washing' }, 'Wash started, before photos added') }
  const care1 = careOf(r), steps = [...(care1 ? [['Special care first', care1.steps.join(' '), 3]] : []), ...CHECK.filter(([c]) => !(care1 && /matte/i.test(r.finish || '') && /shine/i.test(c))), ...(inside ? INSIDE : [])], at = r.step || 0
  const stage = r.status === 'matched' ? 0 : r.status === 'enroute' ? 1 : r.status === 'arrived' ? 2 : r.status === 'washing' ? (r.after >= 4 || at >= steps.length ? 4 : 3) : 5
  /* W-26.2: existing damage is recorded, or "none found" is ticked, before the wash can start */
  const dmgOk = picsOf(r, 'before').length > 0 || !!r.noDmg
  const step1 = r.before >= 4 && dmgOk
  /* S-17.6: a gate or door code is shown on the day of the job only */
  const jobDay = /^Today/.test(r.when || '') || (!!r.startAt && new Date(r.startAt).toDateString() === new Date().toDateString())
  const gate = r.gate || (/lot|garage|gate/i.test(r.note || '') ? '#4410 (sample)' : ''), gateRow = !gate ? '' : stage === 5 ? 'Hidden after the job' : jobDay ? gate : 'Shown on the day of the job'
  const keyRow = !opensCar(r) ? '' : key ? /* S-11.12 */ <>Customer consent on record. Photo the key when you pick it up and when you return it. <Draft /></> : 'No consent on record. Don’t take a key: without it, exterior only.'
  const P = PROBS[why] || {}, probOk = !!why && (!P.photo || shots > 0) && (!P.note || pnote.trim().length > 3)
  const closeProb = () => { setProb(false); setWhy(''); setShots(0); setPnote('') }
  const sendProb = () => { const now = Date.now()
    set((p) => ({ messages: [{ id: 'm' + now, name: 'Marco Diaz (washer)', topic: why, phone: '(650) 555-0141', ago: 'Just now', req: r.id, open: true, thread: [['them', why + '.' + (pnote.trim() ? ' ' + pnote.trim() : '') + (shots ? ` (${shots} photo${shots > 1 ? 's' : ''} attached)` : '')]] }, ...p.messages] }))
    /* W-11.5 */ if (P.k === 'find') req(r.id, { hold: 'Car not found', holdAt: now, wait: { k: 'find', at: now } }, 'Washer cannot find the car')
    /* W-11.6 */ if (P.k === 'street') req(r.id, { hold: 'Parked on the street', holdAt: now }, 'Car is parked on the street: customer asked to move it to a private spot or reschedule')
    /* W-11.7 */ if (P.k === 'pm') req(r.id, { hold: 'Property management stopped the wash', holdAt: now }, 'Property management stopped the wash: job paused, team alerted')
    /* S-11.9 */ if (P.k === 'unlock') req(r.id, { wait: { k: 'unlock', at: now } }, 'Customer isn’t unlocking the car: calling the customer')
    /* K59 */ if (P.k === 'late') req(r.id, { lateSaid: now }, 'Washer is running late: over 15 minutes the customer gets a text with the new arrival time')
    toast(P.k === 'find' ? 'The team has been alerted and will call the customer.' : P.k === 'street' ? 'Sent. We asked the customer to move the car. Don’t start until it’s off the street.' : P.k === 'pm' ? 'Job paused. The team has been alerted.' : P.k === 'unlock' ? 'We’re calling the customer now.' : P.k === 'late' ? `Sent. Over ${s.setup.lateMin || 15} minutes late, ${cust} gets a text with your new arrival time.` : 'Sent to the team. Wait for a text.'); closeProb() }
  /* S-32.11: the finish location is checked against the address; far away means review before payout */
  const finish = () => { setFin(false)
    if (far) return req(r.id, { status: 'done', jobNotes: notes, finReview: 'Finish location far from the address' }, 'Finished far from the address: under review, payout waits for the team')
    req(r.id, { status: 'done', jobNotes: notes }, 'Wash complete, after photos and receipt sent'); set((p) => ({ payouts: p.payouts.map((x) => x.paid ? x : { ...x, amount: x.amount + r.payout + (r.pretip || 0), jobs: [...x.jobs, r.id] }) })) }
  const sendMsg = () => { const t = msg.trim(); if (!t) return; req(r.id, (x) => ({ chat: [...(x.chat || []), ['me', t]] }), 'Marco messaged the customer in the app'); setMsg('') }
  const titles = [arriveBy(r), arriveBy(r), 'Before you start', 'Wash in progress', 'Take the after photos', 'Job done']
  const subs = [r.when, `${r.when} · heading to the car`, `Four photos before you touch the car: front, back, left and right. They protect you and ${cust}.`, 'One step at a time.', `Same four sides as before. ${cust} gets these with the receipt.`, `${cust} · ${SERVICES[r.service].name}`]
  const details = [['Key handover', keyRow], ['Gate or door code', gateRow]]
  const svc = svcOf(r), pay = '$' + r.payout + (r.pretip ? ` + $${r.pretip} tip` : ''), dx = isDirty(r) ? dirtyOf(r).pay : 0, x = sessOf(s)
  /* K59: arrival is shown on the customer's wash page and sent by email; no routine text. W-17.2: far from the address asks for a photo first */
  const atCar = `Tap I’ve arrived. ${cust} is told on their wash page and by email${lock ? ' and gets ready to share the start PIN' : ''}.`
  const arrive = (far2) => { const noLoc = !far2 && !s.washer.locOk && !s.washer.online; req(r.id, { status: 'arrived', ...(far2 ? { farArrive: 0.6 } : {}), ...(noLoc ? { noLocArrive: true } : {}) }, far2 ? 'Marco marked arrival 0.6 miles from the address: photo added, flagged to the team' : 'Marco has arrived'); if (far2) set((p) => ({ issues: [newIssue(r, 'Arrival far from the address', `Arrival was marked about 0.6 miles from ${r.address}. The washer added a photo of the car.`), ...p.issues] })); if (noLoc) req(r.id, {}, 'Arrival marked by hand, without location: flagged for the team'); setFarA(''); toast(cust + ' was told on their wash page: your washer is here') }
  const pinOk = !lock || pin === r.pin
  const arrivalNote = lock ? `Ask ${cust} for the start PIN before you open the car.` : r.extOnly ? 'Exterior only: don’t open the car.' : 'The customer does not need to be there for an exterior wash.'
  const contact = r.hold !== true && <span className="row wrap" style={{ '--g': '8px' }}><Btn kind="line sm" icon={PhoneCall} onClick={() => setCall(true)}>Call customer</Btn><Btn kind="line sm" icon={MessageSquare} onClick={() => setChat(true)}>Message customer</Btn></span>
  return <Page w="1160px">
    <div className="cols2 wide-l"><div className={'stack' + (p2 && stage > 0 && stage < 5 ? ' jobmode' : '')}>
    {/* job mode: the top line says what matters now. W-17.4: the emergency button is on the job page at every step */}
    {stage === 0 ? <div className="stack acc-head" style={{ '--g': '6px' }}><h1 className="h1" id="job-title"><span className="acc-dim">Accepted!</span> You got the job.</h1><span className="muted">Here is what you need for {dayOf(r)}.</span></div>
    : <div className="jobtop"><button type="button" className="btn icon jt-home" aria-label="Current session" onClick={() => setSess(true)}><Home size={20} /></button><span className="grow"><h1 className="h2" id="job-title">{titles[stage]}</h1><span className="muted small">{subs[stage]}</span></span><Btn kind="sm danger" icon={Siren} onClick={() => setSafe(true)}>Emergency</Btn></div>}
    <div className="steps">{titles.map((_, k) => <i key={k} className={k < stage ? 'on' : k === stage ? 'now' : ''} />)}</div>
    {r.hold && typeof r.hold !== 'string' && stage < 4 && <div className="banner bad"><PhoneCall size={18} /><span><b>Wait. Don’t start.</b> The customer asked us to call them. Please wait by your car and don’t contact them. We’ll text you in a few minutes.</span></div>}
    {stage < 5 && <JobHold r={r} />}
    {stage > 1 && <OfflineStrip r={r} />}
    {r.extOnly && stage < 5 && <div className="banner warn"><Lock size={18} /><span><b>Exterior only on this job.</b> {cust} didn’t unlock the car, so the interior steps are removed. <span id="ext-waitpay">Waiting pay · ${r.waitPay || PROP.waitPay} <Proposed /> · paid by WashCarts, not the customer.</span></span></div>}
    {r.proposed && <div className="card tint-sky stack" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><CalendarClock size={20} /><span><b style={{ display: 'block' }}>{cust} asked to move this job</b><span className="small">From {r.when} to <b>{r.proposed}</b>.</span></span></span>
      <div className="row wrap"><Btn kind="sm" onClick={() => { req(r.id, { when: r.proposed, proposed: null }, `Marco confirmed ${r.proposed}`); toast('New time confirmed. We told ' + cust + '.') }}>I can do it</Btn><Btn kind="sm line" onClick={() => { req(r.id, { declined: r.proposed, proposed: null }, `Marco can’t make ${r.proposed}`); toast('We told ' + cust + '. The job stays at the old time.') }}>I can’t make it</Btn></div></div>}
    {/* accepted, not yet on the way: the older demo's look. Two cards (the job, the car), a note, one button; everything else stays below, compact */}
    {stage === 0 && <>
      <div className="card acc-card" id="acc-job"><span className="eyebrow">The job</span>
        <ARow k="Service" v={SERVICES[r.service].name + (r.service === 'exterior' ? ', waterless' : '')} /><ARow k="Add-ons" v={addsOf(r).join(', ')} /><ARow k="Special care" v={careOf(r) ? careOf(r).label.replace('Special care · ', '') : ''} />
        <ARow k="When" v={r.when + (r.flexWin ? ` · you come ${r.flexWin}` : '')} id="acc-when" />{/* the team's note for the job day */}{p2 && <ARow k="Team note" v={r.washerNote} id="acc-teamnote" />}<ARow k="You get" v={pay} id="acc-pay" />{dx > 0 && <ARow k="Dirty-car extra" v={<DirtyVal r={r} />} id="acc-dirty" />}{/* A35 */}{r.rewashOf && <ARow k="Fix visit" v={r.fixWhat || 'Free re-wash of ' + r.rewashOf} id="acc-fix" />}</div>
      <div className="card acc-card" id="acc-car"><span className="eyebrow">The car</span>
        <ARow k="Car" v={r.car + (r.size ? ' · ' + r.size : '')} /><ARow k="Plate" v={r.plate || 'Not added yet. We text it when the customer adds it.'} /><ARow k="Where" v={r.address} /><ARow k="Spot" v={[r.parked, r.note].filter(Boolean).join(' · ')} /></div>
      <span className="muted small" id="acc-note">{arrivalNote}</span>
      {careOf(r) && <div className="banner warn"><span><b>{careOf(r).label}.</b> {careOf(r).steps.join(' ')} Take close-ups of the roof and any special surface with your before photos.</span></div>}
      {/* S-17.3 */}{p2 && r.idFail && <div className="banner bad" id="job-idfail"><AlertTriangle size={18} /><span><b>No match: this job can’t start.</b> The identity check didn’t match your profile photo. Our team is calling you. <P2Tag /></span></div>}
      <NetGuard id="net-line"><div className="stickycta"><Btn kind="block" icon={Navigation} disabled={p2 && !!r.idFail} onClick={() => req(r.id, { status: 'enroute' }, 'Marco is on the way')}>I’m on my way</Btn></div></NetGuard>
      {/* S-11.11 */}
      <span className="row wrap" id="acc-actions" style={{ '--g': '8px' }}>{r.hold !== true && <><Btn kind="line sm" icon={PhoneCall} onClick={() => setCall(true)}>Call customer</Btn><Btn kind="line sm" icon={MessageSquare} onClick={() => setChat(true)}>Message customer</Btn></>}<Btn kind="sm line" icon={Navigation} onClick={() => setNav(true)}>Directions</Btn></span>
      <div className="card lrows acc-more">
        <details className="lrow fold" id="upon-arrival" open><summary><FileText size={18} /><span className="grow"><b>Upon arrival</b><span className="muted small">Start PIN, gate code and key handover.</span></span><ChevronDown size={18} className="chev" /></summary>
          <KV rows={[['Start PIN', lock ? `Ask ${cust} for it before you open the car.` : 'Not needed on this job.'], ...details, ['At the car', atCar]]} /></details>
        <details className="lrow fold" id="job-services"><summary><ListChecks size={18} /><span className="grow"><b>{svc.length} service{svc.length > 1 ? 's' : ''}</b><span className="muted small">{svc.join(' · ')}</span></span><ChevronDown size={18} className="chev" /></summary>
          <KV rows={[['Service', SERVICES[r.service].name + (r.service === 'exterior' ? ', waterless' : '')], ['Add-ons', addsOf(r).join(', ')], ['Special care', careOf(r) ? careOf(r).label.replace('Special care · ', '') : ''], ['Condition', r.condition], ['When', r.when], ['Guaranteed pay', pay]]} /></details></div>
      {/* W-8.7: an accepted job can be dropped up to 3 hours before the start; after that the team handles it */}
      {hoursUntil(r) < 3 && <div className="card flat stack" style={{ '--g': '8px' }}><span className="small">Less than 3 hours to the start, so this job can’t be dropped in the app. Can’t make it? Tell the team now.</span><Btn kind="sm line" icon={LifeBuoy} to="help" style={{ alignSelf: 'start' }}>Contact the team</Btn></div>}
      {/* W-17.4: emergency stays on the job page at every step */}
      <span className="row wrap" id="acc-tools" style={{ '--g': '8px' }}><Btn kind="ghost sm" icon={Home} onClick={() => setSess(true)}>Current session</Btn>{hoursUntil(r) >= 3 && <button className="btn sm ghost" onClick={() => setDrop(true)}>Drop this job</button>}<Btn kind="ghost sm" icon={AlertTriangle} onClick={() => setProb(true)}>Something is wrong</Btn><Btn kind="sm danger" icon={Siren} onClick={() => setSafe(true)}>Emergency</Btn></span>
      <Sheet net open={drop} onClose={() => setDrop(false)} title="Drop this job?"><p className="muted small">You can drop an accepted job up to 3 hours before the start. The job goes back to matching and {cust} is re-matched with another washer.</p><Btn kind="danger" onClick={() => { req(r.id, { status: 'matching', washerId: null, droppedBy: 'w1', since: Date.now(), excluded: [...(r.excluded || []), 'w1'] }, 'Washer dropped the job more than 3 hours before the start: re-opened for matching'); setDrop(false); toast(`Dropped. ${cust} is being re-matched with another washer.`); go('w-jobs') }}>Drop the job</Btn><Btn kind="ghost" onClick={() => setDrop(false)}>Keep it</Btn></Sheet></>}
    {/* job mode: one card with everything for the way there, and one button for the current step */}
    {stage === 1 && <><div className="card stack jobcard" style={{ '--g': '10px' }}><span className="eyebrow">Your job</span><b className="h2" id="job-who">{cust} · {svc.join(' + ')}</b>
        {/* S-11.11 */}{contact}
        <div className="lrows">
          <span className="lrow"><MapPin size={18} /><span className="grow"><b>{r.address}</b><span className="muted small">{r.parked}{r.note ? ' · ' + r.note : ''}</span></span><Btn kind="sm line" icon={Navigation} onClick={() => setNav(true)}>Directions</Btn></span>
          <span className="lrow"><Car size={18} /><span className="grow"><b>{r.car}{r.plate ? ' · ' + r.plate : ''}</b><span className="muted small">{r.size}{r.plate ? '' : ' · plate not added yet. We text it when the customer adds it.'}</span></span></span>
          <details className="lrow fold" id="upon-arrival" open><summary><FileText size={18} /><span className="grow"><b>Upon arrival</b><span className="muted small">{arrivalNote}</span></span><ChevronDown size={18} className="chev" /></summary>
            <KV rows={[...details, ['At the car', atCar]]} /></details>
          <details className="lrow fold" id="job-services"><summary><ListChecks size={18} /><span className="grow"><b>{svc.length} service{svc.length > 1 ? 's' : ''}</b><span className="muted small">{svc.join(' · ')}</span></span><ChevronDown size={18} className="chev" /></summary>
            <KV rows={[['Service', SERVICES[r.service].name + (r.service === 'exterior' ? ', waterless' : '')], ['Add-ons', addsOf(r).join(', ')], ['Special care', careOf(r) ? careOf(r).label.replace('Special care · ', '') : ''], ['Condition', r.condition], ['When', r.when], ['Guaranteed pay', pay]]} /></details>
        </div></div>
      {careOf(r) && <div className="banner warn"><span><b>{careOf(r).label}.</b> {careOf(r).steps.join(' ')} Take close-ups of the roof and any special surface with your before photos.</span></div>}
      <NetGuard id="net-line"><div className="stickycta"><Btn kind="block" icon={MapPin} onClick={() => p2 && s.washer.simFarArrive ? setFarA('ask') : arrive()}>I’ve arrived</Btn></div></NetGuard>
      <span className="muted xs">Location not working? You can still mark your arrival by hand with this button.</span></>}
    {/* before the wash: step 1 the photos and the damage record, step 2 the PIN when the car is opened; one button for the current step */}
    {stage === 2 && <>{/* W-26.1 (Phase 2) */}{p2 && !s.camOk && <CamGate onGo={() => set({ camOk: true })} />}<span className="eyebrow" id="before-step1">{lock ? 'Step 1 of 2 · ' : ''}Take 4 before photos</span>
      <SidePhotos r={r} at="before" />
      <span className="muted xs">One of each side: front, back, left and right. Camera is required for job photos. They are taken in the app, at the car.</span>
      <MorePhotos r={r} at="before" />
      {/* S-11.12 */}
      {lock && <><span className="eyebrow" id="before-step2">Step 2 of 2 · when the car is opened</span><div className={'card stack' + (step1 ? '' : ' later')} style={{ '--g': '8px' }}><span className="row" style={{ '--g': '8px' }}><KeyRound size={18} /><b>Ask {cust} for the start PIN</b></span><span className="muted small">The inside is part of this job, so you need {cust}’s 4-digit PIN before you open the car{key ? ' or take the key' : ''}. They see it on their wash page and in their confirmation email. Interior work can’t start without it.</span>
        <Input id="job-pin" inputMode="numeric" autoComplete="one-time-code" maxLength={4} placeholder="••••" aria-label="Start PIN" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinErr('') }} style={{ maxWidth: 160, letterSpacing: '.4em', fontSize: '1.3rem' }} />
        {pinErr && <small className="err">{pinErr}</small>}<span className="muted xs">Sample: {cust}’s PIN is {r.pin}.</span></div></>}
      {/* S-11.12 consent on record; S-32.5: the key is handed over only after the start PIN is correct */}
      {key && inside && <div className="card stack" id="key-card" style={{ '--g': '8px' }}><span className="row wrap" style={{ '--g': '8px' }}><KeyRound size={18} /><b>Key handover: customer consent on record</b><Draft /></span><span className="muted small">Take a photo when you pick the key up, and another when you put it back.</span>
        {pinOk || r.keyUp ? <div className="grid" style={{ '--min': '140px', '--g': '8px' }}><Photo label="Photo: key picked up" full={!!r.keyUp} onAdd={() => req(r.id, { keyUp: true }, lock ? 'Start PIN correct; key picked up: photo added' : 'Key picked up: photo added')} /></div>
          : <><Btn kind="line sm" icon={KeyRound} disabled style={{ alignSelf: 'start' }}>Take the key</Btn><span className="small" id="key-locked">Enter {cust}’s start PIN first. The key is handed over only after the PIN is correct.</span></>}</div>}
      <SuggestExtra r={r} />
      {!dmgOk && r.before >= 4 && <span className="small err">Record existing damage, or tick “No existing damage found”, to start.</span>}
      <div className="stickycta">{r.before < 4 ? <Btn kind="block" icon={Camera} onClick={() => req(r.id, sidePatch(r, 'before') || {})}>Take the before photos</Btn>
        : <NetGuard id="net-line"><Btn kind="block" disabled={!dmgOk || !!r.hold || !!r.wait || (lock && pin.length < 4) || (key && inside && !r.keyUp) || extraPending(r)} onClick={start}>Start the wash</Btn></NetGuard>}</div></>}
    {r.status === 'washing' && <StepMsgs r={r} steps={steps} at={at} />}
    {stage === 3 && <><WashGuide key={at} r={r} steps={steps} at={at} hold={!!r.hold || !!r.wait} />
      {/* the earlier interior, child-seat and guide items stay here, one tap away */}
      <details className="more" id="wash-more"><summary>More<ChevronDown size={18} className="chev" /></summary><div className="stack" style={{ '--g': '10px' }}>
        <ol className="allsteps">{steps.map((c, k) => <li key={c[0]} className={k < at ? 'done' : k === at ? 'now' : ''}>{c[0]} <span className="muted">· {c[2]} min</span></li>)}</ol>
        {/* S-17.7 */}
        {inside && <label className="check"><input id="child-seat" type="checkbox" checked={!!r.childSeat} disabled={!!r.childSeat} onChange={() => { req(r.id, (x) => ({ childSeat: true, chat: [...(x.chat || []), ['sys', 'Please check your child seat is fitted correctly']] }), 'Washer removed and refitted a child seat; customer told to check it'); toast(cust + ' was told: please check your child seat is fitted correctly') }} /><span>I removed and refitted a child seat{r.childSeat && <span className="muted xs" style={{ display: 'block' }}>{cust} was told: “Please check your child seat is fitted correctly”.</span>}</span></label>}
        <span className="row wrap" style={{ '--g': '8px' }}>{inside && !r.insideDone && <Btn kind="sm line" onClick={() => { req(r.id, { insideDone: true }, 'Inside done; customer told they can lock the car'); toast(cust + ' was told: the inside is done, you can lock the car') }}>Inside done: tell {cust} to lock</Btn>}<Btn kind="line sm" to="w-guide" icon={BookOpen}>Open the wash guide</Btn></span></div></details></>}
    {/* one screen for the after photos, then the finish location check */}
    {stage === 4 && <><span className="eyebrow" id="after-step">Take 4 after photos</span><SidePhotos r={r} at="after" />
      <MorePhotos r={r} at="after" />
      {key && r.keyUp && <div className="card stack" style={{ '--g': '8px' }}><span className="row" style={{ '--g': '8px' }}><KeyRound size={18} /><b>Return the key</b></span><span className="muted small">Put the key back where you found it and take a photo. Required to finish.</span><div className="grid" style={{ '--min': '140px', '--g': '8px' }}><Photo label="Photo: key returned" full={!!r.keyBack} onAdd={() => req(r.id, { keyBack: true }, 'Key returned: photo added')} /></div></div>}
      {r.after < 4 && at >= steps.length && <button type="button" className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => req(r.id, { step: steps.length - 1 })}>Back to the wash steps</button>}
      <div className="stickycta">{r.after < 4 ? <Btn kind="block" icon={Camera} onClick={() => req(r.id, sidePatch(r, 'after') || {})}>Take the after photos</Btn>
        : <Btn kind="block" disabled={key && r.keyUp && !r.keyBack} onClick={() => setFin(true)}>Finish the job</Btn>}</div></>}
    {/* the summary after a job: the day so far, then this job split into base pay and tip */}
    {stage === 5 && <>{r.finReview && r.status !== 'paid' && <div className="card stack center reviewcard"><Badge tone="warn">Under review</Badge><b className="h2">Your payout for this job waits for the team</b><span className="small">Your location at the finish was far from the job address. A person on the team checks the job, then releases the ${r.payout}. Nothing is taken away while it is checked.</span><Btn kind="sm line" icon={LifeBuoy} to="help">Contact the team</Btn></div>}
      <div className="stack center" id="today" style={{ '--g': '2px' }}><span className="muted small">Today so far</span><span className="big" id="today-total" style={{ fontSize: '3rem' }}>${x.total}</span></div>
      <div className="card flat"><KV rows={[['Time online', x.online], ['Jobs done', String(x.jobs)]]} /></div>
      <div className="card stack" id="job-pay" style={{ '--g': '6px' }}><span className="row between"><b>This job</b><b className="num">${r.payout + tipOf(r)}</b></span>
        <span className="row between small"><span className="muted">Base pay</span><span className="num">${r.payout - dx}</span></span>
        {dx > 0 && <span className="row between small"><span className="muted">Dirty-car extra <Proposed /></span><span className="num">+${dx}</span></span>}
        {/* S-11.9 */}{r.waitPay > 0 && <span className="row between small" id="sum-waitpay"><span className="muted">Waiting pay <Proposed /> · paid by WashCarts, not the customer</span><span className="num">${r.waitPay}</span></span>}
        <span className="row between small"><span className="muted">Tip from {cust}</span><span className="num">{tipOf(r) ? '$' + tipOf(r) : r.status === 'done' || !r.paidAt || Date.now() - r.paidAt < 864e5 ? 'open for 24 h' : 'none'}</span></span>
        <span className="muted xs">{r.finReview && r.status !== 'paid' ? 'Not in today’s total yet: it is added when the team releases it.' : 'Tips are 100% yours. Added to this week’s payout, sent on Friday.'}</span></div>
      <SidePairs r={r} id="sum-photos" /><div className="stickycta"><Btn kind="block" to="w-offers">Find more jobs</Btn></div></>}
    {/* S-11.11: in-app messages and masked calls, both logged */}
    {stage > 1 && stage < 5 && contact}
    {stage > 0 && stage < 5 && <span className="row wrap" style={{ '--g': '8px' }}><Btn kind="ghost sm" icon={AlertTriangle} onClick={() => setProb(true)}>Something is wrong</Btn></span>}
    {/* samples for the Phase 2 job-mode pieces: W-11.10 offline photos, W-17.2 far arrival, W-23.3 high-contrast theme */}
    {p2 && <div className="card flat stack" id="job-proto" style={{ '--g': '10px' }}><span className="row wrap" style={{ '--g': '6px' }}><span className="eyebrow">Prototype</span><P2Tag /></span>
      <label className="row between small"><b>Sample: go offline</b><Switch on={!!s.washer.offline} label="Sample: go offline" onChange={(v) => set((p) => ({ washer: { ...p.washer, offline: v } }))} /></label>
      <label className="row between small"><b>Sample: my location is far when I arrive</b><Switch on={!!s.washer.simFarArrive} label="Sample: my location is far when I arrive" onChange={(v) => set((p) => ({ washer: { ...p.washer, simFarArrive: v } }))} /></label>
      <label className="row between small"><span><b style={{ display: 'block' }}>Job mode: high-contrast light theme</b><span className="muted xs">While a job is in progress. Large buttons and the larger timer are always on in job mode.</span></span><Switch on={!!s.washer.hc} label="Job mode: high-contrast light theme" onChange={(v) => set((p) => ({ washer: { ...p.washer, hc: v } }))} /></label></div>}
    </div>{stage > 0 && <aside className="stack only-w"><div className="card stack" style={{ '--g': '8px' }}><span className="eyebrow">This job</span><KV rows={[['Service', SERVICES[r.service].name], ['Add-ons', addsOf(r).join(', ')], ['Special care', careOf(r) ? careOf(r).label.replace('Special care · ', '') : ''], ['When', r.when], ['Car', `${r.size} · ${r.car}`], ['Plate', r.plate || 'Not added yet'], ['Address', r.address], ['Parked', r.parked], ['Access note', r.note], ...details, ['Guaranteed pay', pay]]} /></div>{stage < 5 && <MapArt />}</aside>}</div>
    <SessionSheet open={sess} onClose={() => setSess(false)} job />
    <Sheet open={safe} onClose={() => setSafe(false)} title="Emergency"><p className="muted small">If you feel unsafe, leave first. Your safety comes before any job.</p><a className="btn danger" href="tel:911"><PhoneCall size={18} />Call 911</a>
      <Btn kind="line" icon={Siren} onClick={() => { set((p) => ({ issues: [{ id: 'i' + Date.now(), kind: 'Washer emergency', urgent: true, req: r.id, who: 'Marco Diaz (washer)', note: `Emergency alert from the washer during job ${r.id} at ${r.address}. Call the washer now.`, status: 'Open', ago: 'Just now' }, ...p.issues] })); req(r.id, {}, 'Washer raised an emergency alert: team notified'); setSafe(false); toast('The team has been alerted and will call you now.') }}>Alert the WashCarts team</Btn></Sheet>
    <Sheet net open={prob} onClose={closeProb} title="Something is wrong"><p className="muted small">Message us before you start. Never wash a car parked on a public street.</p>
      <Chips options={['I can’t find the car', 'Car is parked on the street', 'Property management stopped the wash', ...(lock && stage === 2 ? ['Customer isn’t unlocking the car'] : []), 'No space to walk around it', 'Too muddy for a waterless wash', 'I’m running late']} value={why} onChange={(v) => { setWhy(v); setShots(0) }} />
      {P.say && <span className="small" id="prob-say">{P.say.replace('10-minute', (s.setup.waitMin || 10) + '-minute').replace('15 minutes', (s.setup.lateMin || 15) + ' minutes').replace('{c}', cust)}</span>}
      {(P.photo || P.k === 'pm') && <SamplePhoto id="prob-photo" n={shots} need={!!P.photo} onAdd={() => setShots(shots + 1)} />}
      {P.k === 'pm' && <textarea id="prob-note" className="input" rows={2} placeholder="What were you told, and by whom? (required)" value={pnote} onChange={(e) => setPnote(e.target.value)} />}
      <Btn disabled={!probOk} onClick={sendProb}>Message the team</Btn></Sheet>
    <Sheet net open={chat} onClose={() => setChat(false)} title={'Message ' + cust}><span className="muted xs">Messages stay in the app and are logged with the job. No phone numbers are shared.</span>
      <div className="wchat">{(r.chat || []).length ? r.chat.map(([who, t], k) => <span key={k} className={'wmsg ' + who}>{who === 'sys' && <small>WashCarts to {cust}</small>}{t}</span>) : <span className="muted small">No messages yet.</span>}</div>
      <div className="row"><Input id="chat-text" placeholder={'Write to ' + cust} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMsg()} /><Btn kind="sm" disabled={!msg.trim()} onClick={sendMsg}>Send</Btn></div></Sheet>
    <Sheet open={call} onClose={() => setCall(false)} title={'Call ' + cust}><p className="small">Calls go through a masked WashCarts number from your registered phone and are logged.</p><p className="muted small">You and {cust} never see each other’s number.</p>
      <Btn icon={PhoneCall} onClick={() => { req(r.id, {}, 'Marco called the customer through the masked number'); setCall(false); toast('Sample: calling ' + cust + ' through the masked WashCarts number') }}>Start the masked call</Btn><Btn kind="ghost" onClick={() => setCall(false)}>Cancel</Btn></Sheet>
    <Sheet open={fin} onClose={() => setFin(false)} title="Finish the job"><p className="muted small">When you finish, we check your location against the job address. Location matching is required for every job in the pilot.</p>
      <div className="card flat stack" style={{ '--g': '8px' }}><span className="eyebrow">Prototype</span><label className="row between small"><b>Simulate: I’m far from the address</b><Switch on={far} label="Simulate: I’m far from the address" onChange={setFar} /></label></div>
      {far ? <div className="banner warn"><AlertTriangle size={18} /><span>Your location is far from {r.address}. If you finish now the job goes <b>under review</b> and your payout waits for the team.</span></div> : <div className="banner ok"><Check size={18} /><span>Your location matches the job address.</span></div>}
      {/* W-12.7: a few words about the job for the next washer at this address */}
      {p2 && <div className="stack" id="job-notes" style={{ '--g': '8px' }}><span className="row wrap" style={{ '--g': '6px' }}><span className="eyebrow">How was this job?</span><P2Tag /></span><Chips multi options={['Car was as described', 'Dirtier than described', 'Easy access', 'Hard to find', 'Needs a gate code']} value={notes} onChange={setNotes} /><span className="muted xs">Optional. It helps the next washer at this address. The customer doesn’t see it.</span></div>}
      <Btn kind="block" onClick={finish}>{far ? 'Finish and send for review' : 'Confirm and finish'}</Btn><Btn kind="ghost" onClick={() => setFin(false)}>Not yet</Btn></Sheet>
    {/* W-17.2: the location is far from the address when arrival is marked */}
    <Sheet open={!!farA} onClose={() => setFarA('')} title="You seem to be 0.6 miles from the address"><span className="row wrap" style={{ '--g': '6px' }}><P2Tag /></span>
      {farA === 'photo' ? <GuidedCam id="far-photo" tip="The car and where it is parked, in one photo" onShot={() => arrive(true)} />
        : <><p className="small">Arrival is checked within {PROP.nearMiles} miles of {r.address} <Proposed />. If you are at the car, add a photo of it and carry on. The team sees the note.</p>
          <Btn icon={Camera} onClick={() => setFarA('photo')}>I’m at the car: add a photo</Btn><Btn kind="ghost" onClick={() => setFarA('')}>Not there yet</Btn></>}</Sheet>
  <NavApps open={nav} onClose={() => setNav(false)} address={r.address} />
  </Page>
}
/* W-9.4: a job row that opens its pay split: base, add-on, tip */
const jobOf = (s, j) => s.requests.find((x) => x.id === j) || OLD_JOBS[j]
const JobPay = ({ r }) => { const x = splitOf(r); return <details className="item jobpay" id={'pay-' + r.id}>
  <summary><span className="ic"><Car size={19} /></span><span className="grow"><span className="h3" style={{ display: 'block' }}>{SERVICES[r.service].name}</span><span className="muted small" style={{ display: 'block' }}>{r.when} · {r.car}</span></span><span className="stack" style={{ '--g': '2px', alignItems: 'flex-end' }}><b className="num">${r.payout}</b>{x.tip ? <span className="xs" style={{ color: 'var(--ok)' }}>+ ${x.tip} tip</span> : null}</span><ChevronDown size={18} className="chev" /></summary>
  <span className="small jobsplit">{splitLine(r)}</span>
  {/* S-11.9 */}{x.wait > 0 && <span className="small jobsplit">Waiting pay ${x.wait} <Proposed /> · paid by WashCarts, not the customer</span>}</details> }
export function Earnings() {
  const { s, set, toast } = useStore(), [inst, setInst] = useState(false), [year, setYear] = useState('2026'), p2 = !pilotOnly(s)
  const open = s.payouts.find((p) => !p.paid), past = s.payouts.filter((p) => p.paid)
  /* W-9.5: a failed bank payout. The failure lives on the open payout; the amount keeps waiting, nothing is lost */
  const [bank, setBank] = useState(false), [holder, setHolder] = useState('Marco Diaz'), [routing, setRouting] = useState(''), [acct, setAcct] = useState('')
  const failed = open && open.failed, last4 = s.washer.bankLast4 || '6612', bankOk = holder.trim() && routing.length === 9 && acct.length >= 4
  const upOpen = (f2) => set((p) => ({ payouts: p.payouts.map((x) => x.paid ? x : f2(x)) }))
  const simFail = (v) => upOpen((x) => { const { failed: _f, retry: _r, ...rest } = x; return v ? { ...rest, failed: { reason: 'The bank rejected the transfer: account closed', at: today() } } : rest })
  const saveBank = () => { set((p) => ({ washer: { ...p.washer, bankLast4: acct.slice(-4) }, payouts: p.payouts.map((x) => { if (x.paid) return x; const { failed: _f, ...rest } = x; return { ...rest, retry: true } }) })); setBank(false); setRouting(''); setAcct(''); toast('Bank details saved. We’ll retry on the next payout day.') }
  const askTeam = () => { set((p) => ({ messages: [{ id: 'm' + Date.now(), name: 'Marco Diaz (washer)', topic: 'Payout failed', phone: '(650) 555-0141', ago: 'Just now', open: true, thread: [['them', `My payout of $${open.amount} didn’t go through. ${failed.reason}. Can you help?`]] }, ...p.messages], payouts: p.payouts.map((x) => x.paid ? x : { ...x, failed: { ...x.failed, asked: true } }) })); toast('Message sent to the team. We’ll get back to you.') }
  const tips = open ? open.jobs.reduce((a, j) => a + ((s.requests.find((x) => x.id === j) || {}).tip || 0) + ((s.requests.find((x) => x.id === j) || {}).pretip || 0), 0) : 0
  const waiting = s.requests.filter((r) => r.washerId === 'w1' && r.finReview)
  /* W-9.2: the week's own rating, from the ratings of this week's jobs */
  const stars = open ? open.jobs.map((j) => (jobOf(s, j) || {}).rating).filter(Boolean) : [], wk = stars.length ? (stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1) : ''
  /* W-9.3: a tip added after the job is announced once */
  const tipNew = p2 && s.requests.find((r) => r.washerId === 'w1' && r.tip && r.paidAt && !(s.washer.tipSeen || []).includes(r.id)), tipDay = tipNew ? (/^(today|tomorrow)/i.test(tipNew.when || '') ? dayOf(tipNew) + '’s job' : 'your ' + (tipNew.when || '').split(',')[0] + ' job') : ''
  return <Page w="1160px" title="Earnings">
    <JobBar />
    {tipNew && <div className="card flat row tipnote" id="tip-new" style={{ '--g': '10px' }}><Bell size={18} /><span className="grow"><b style={{ display: 'block' }}>New: {first(tipNew)} added a ${tipNew.tip} tip to {tipDay}</b><span className="muted small">Tips are 100% yours and go out with this week’s payout.</span></span><P2Tag /><button type="button" className="btn sm ghost" onClick={() => set((p) => ({ washer: { ...p.washer, tipSeen: [...(p.washer.tipSeen || []), tipNew.id] } }))}>Dismiss</button></div>}
    {/* the session figures, same as on the job summary */}
    <div className="card flat row between wrap" id="today-so-far" style={{ '--g': '8px' }}><span><span className="eyebrow">Today so far</span><b className="h2 num" style={{ display: 'block' }}>${sessOf(s).total}</b></span><span className="muted small">{sessOf(s).jobs} job{sessOf(s).jobs === 1 ? '' : 's'} done · {sessOf(s).online} online</span></div>
    <div className="cols2"><div className="stack">
    {/* W-9.5: what happened, that the money is safe, and the two ways forward */}
    {failed && <div className="card stack payfail" id="payout-failed" style={{ '--g': '10px' }}><span className="row top" style={{ '--g': '10px' }}><AlertTriangle size={20} /><span className="grow"><b className="h2" style={{ display: 'block' }}>Your payout didn’t go through</b><span className="small">{failed.reason}.</span></span></span>
      <span className="row small" style={{ '--g': '8px' }}><ShieldCheck size={18} /><b>Your earnings are safe: nothing is lost</b></span>
      <span className="small muted">Your ${open.amount} stays here, waiting for payout, until your bank details work. Tried on {failed.at}, to the account ending {last4}.</span>
      <div className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm" icon={Landmark} onClick={() => setBank(true)}>Update bank details</Btn>{failed.asked ? <Btn kind="sm line" icon={Check} disabled>Team contacted</Btn> : <Btn kind="sm line" icon={LifeBuoy} onClick={askTeam}>Contact the team</Btn>}</div></div>}
    {open && open.retry && !failed && <div className="banner ok" id="payout-retry"><Check size={18} /><span>We’ll retry on the next payout day. Your ${open.amount} goes to the account ending {last4}.</span></div>}
    <div className="card tint-mint stack" style={{ '--g': '4px' }}><span className="row between"><span className="eyebrow">This week</span>{(failed || (open && open.retry)) && <Badge tone="warn">Waiting for payout</Badge>}</span><span className="big" style={{ fontSize: '3rem' }}>${open ? open.amount : 0}</span><span className="small">{open ? open.jobs.length : 0} jobs{tips ? ` · $${tips} in tips` : ''}{/* W-9.2 */}{wk ? <span id="week-rating"> · {wk} ★ this week · {stars.length} rating{stars.length > 1 ? 's' : ''}</span> : ''} · {failed ? 'payout on hold until your bank details are updated' : open && open.retry ? 'we retry on the next payout day' : 'next payout Friday, Dec 18'}</span></div>
    {/* F09: earnings post daily, the weekly payout is free, an instant payout shows its fee first */}
    <div className="card stack" style={{ '--g': '8px' }}><b>How payouts work</b><span className="small muted">Earnings post to this screen every day. The standard weekly payout, every Friday, is free.</span>
      {open && open.instant ? <span className="small">Instant payout requested for this week’s balance.</span> : <Btn kind="sm line" icon={Zap} style={{ alignSelf: 'start' }} disabled={!open || !open.amount} onClick={() => setInst(true)}>Instant payout</Btn>}
      {waiting.length > 0 && <span className="small">{waiting.length} job{waiting.length > 1 ? 's are' : ' is'} under review: that pay is added after the team checks it.</span>}</div>
    {(s.washer.hold || s.washer.closing) && <div className="banner"><span>Your earnings, payouts and tax documents stay available{s.washer.closing ? ' after your account closes' : ' while your account is on hold'}.</span></div>}
    <div className="card stack" style={{ '--g': '8px' }}><span className="row top" style={{ '--g': '10px' }}><Gift size={20} /><span><b style={{ display: 'block' }}>Earn a $25 bonus: finish 10 washes by Sunday</b><span className="small muted">{open ? open.jobs.length : 0} of 10 done. Paid with next week’s payout.</span></span></span><div className="row"><Btn kind="sm" to="w-offers">See offers</Btn><Btn kind="sm ghost" onClick={() => toast('Sample: opens the bonus terms')}>See terms</Btn></div><span className="xs muted">Sample campaign.</span></div>
    <MarketingCard title="Text me about earnings, campaigns and more!" sub="Bonuses, busy hours near you and new kinds of jobs. Not needed to get offers." on={!!s.washer.marketing} onChange={(v) => { set((p) => ({ washer: { ...p.washer, marketing: v } })); toast(v ? 'You’re in. We text you bonuses and campaigns.' : 'No more campaign texts.') }} />
    <Section title="This week’s jobs" sub="Posted daily. Tap a job for its split."><div className="list" id="week-jobs">{open && open.jobs.map((j) => jobOf(s, j)).filter(Boolean).map((r) => <JobPay key={r.id} r={r} />)}</div></Section>
    </div><div className="stack">
    <Section title="Past payouts"><div className="list" id="past-payouts">{past.map((p) => <details key={p.id} className="item jobpay" id={'payout-' + p.id}>
      <summary><span className="ic"><Wallet size={19} /></span><span className="grow"><span className="h3" style={{ display: 'block' }}>Paid {p.when}</span><span className="muted small" style={{ display: 'block' }}>{p.jobs.length} jobs · weekly payout, no fee</span></span><b className="num">${p.amount}</b><ChevronDown size={18} className="chev" /></summary>
      {p.jobs.map((j) => jobOf(s, j)).filter(Boolean).map((r) => <span key={r.id} className="small jobsplit"><b>{(r.when || '').split(',')[0]}</b> · {splitLine(r)}</span>)}</details>)}</div></Section>
    {/* W-9.8: tax documents */}
    <Section title="Payout method"><div className="list"><Row icon={Landmark} title={'Bank account ending ' + last4} sub={failed ? 'The last transfer to this account was rejected.' : 'Set up on our payments provider’s secure page.'} right={<button className="btn sm ghost" onClick={() => toast('Sample: opens the secure payout setup')}>Change</button>} /></div></Section>
    {/* W-9.8: tax documents. The form type and any threshold wait for the accountant, so no figure is named */}
    <Section title="Tax documents" sub="They stay available if your account is on hold."><div className="card stack" id="tax-docs" style={{ '--g': '8px' }}><Chips options={['2026', '2025']} value={year} onChange={setYear} />
      <div className="list"><Row icon={Download} title={'Earnings summary ' + year} sub={year === '2026' ? 'Everything you earned on WashCarts this year, month by month.' : 'No earnings in 2025: you joined in 2026.'} right={<button type="button" className="btn sm line" disabled={year !== '2026'} onClick={() => toast('Sample: downloads your earnings summary for ' + year)}>Download</button>} />
        <Row icon={FileText} title="Tax forms" sub="We tell you when they are ready. Which form applies to you depends on your situation; ask your tax advisor." right={<Badge>Not ready yet</Badge>} />
        <Row icon={Lock} title="If your account is closed" sub="You get a secure link by email to your earnings summary and tax forms." /></div></div></Section>
    </div></div>
    {/* W-9.5: prototype switch for the failed payout */}
    <div className="card flat stack" style={{ '--g': '8px' }}><span className="eyebrow">Prototype</span><label className="row between small"><b>Simulate a failed payout</b><Switch on={!!failed} label="Simulate a failed payout" onChange={(v) => open ? simFail(v) : toast('No open payout this week')} /></label></div>
    <Sheet net open={bank} onClose={() => setBank(false)} title="Update bank details"><p className="small">Enter the account your payouts should go to. Your ${open ? open.amount : 0} is sent there on the next payout day.</p>
      <Field label="Account holder name"><Input id="bank-holder" value={holder} onChange={(e) => setHolder(e.target.value)} /></Field>
      <Field label="Routing number" hint="9 digits"><Input id="bank-routing" inputMode="numeric" placeholder="110000000" value={routing} onChange={(e) => setRouting(e.target.value.replace(/\D/g, '').slice(0, 9))} /></Field>
      <Field label="Account number"><Input id="bank-acct" inputMode="numeric" placeholder="000123456789" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, '').slice(0, 17))} /></Field>
      <span className="muted xs">Sample form. In the real app this opens our payments provider’s secure page.</span>
      <Btn disabled={!bankOk} onClick={saveBank}>Save bank details</Btn><Btn kind="ghost" onClick={() => setBank(false)}>Cancel</Btn></Sheet>
    <Sheet net open={inst} onClose={() => setInst(false)} title="Instant payout"><p className="small">Get this week’s balance of <b>${open ? open.amount : 0}</b> now instead of on Friday.</p>
      <KV rows={[['Balance', '$' + (open ? open.amount : 0)], ['Instant payout fee', 'Fee to be confirmed'], ['Standard weekly payout', 'Free']]} />
      <span className="muted small">You always see the fee here before you confirm. Nothing is taken without your confirmation.</span>
      <Btn onClick={() => { set((p) => ({ payouts: p.payouts.map((x) => x.paid ? x : { ...x, instant: true }) })); setInst(false); toast('Sample: instant payout requested') }}>Confirm instant payout</Btn><Btn kind="ghost" onClick={() => setInst(false)}>Keep the free weekly payout</Btn></Sheet>
  </Page>
}
/* Marketplace Rules, English part of the draft of 17 Dec 2026: section titles with a one-sentence summary each */
const RULES = [['Offer autonomy and accepted jobs', 'You choose when to go online and which offers to take; declining an offer has no penalty, and for a job you accept you keep the agreed scope, price and time or tell support at once.'], ['Eligibility, identity and permissions', 'Use only your own account with accurate, current information and the credentials the service legally needs.'], ['Service and safety', 'Respect the booked package, the customer’s property and local rules, report existing damage or unsafe conditions, and stop unsafe work without retaliation.'], ['Service evidence and privacy', 'Record truthful job status and before and after photos, and use customer information only for the job.'], ['Respect and prohibited conduct', 'Treat everyone with respect; threats, harassment, discrimination, theft, fraud and deliberate damage are prohibited, and a report or rating alone is not a finding.'], ['Complaints and service correction', 'We ask for your account and look at the evidence; a complaint, refund or bad review alone does not establish a breach.'], ['Account actions and proportionality', 'Actions are proportionate and limited in scope and time, a temporary hold is protective and not a final finding, and permanent deactivation is never automatic.'], ['Written notice and review', 'You get the reason category, scope, date and status in writing and can ask for a review: acknowledged within 1 business day, decided within 5 business days where possible.'], ['Earnings, tax records and rights while restricted', 'A restriction does not forfeit earnings or tips you are owed, and earnings information, tax documents, support and review requests stay available.'], ['Updates and acceptance', 'We give notice of material changes, apply them going forward and ask for your agreement when needed.']]
const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], WINDOWS = ['8–10 AM', '10 AM–12 PM', '12–2 PM', '2–4 PM', '4–6 PM']
export function WProfile({ theme, setTheme }) {
  const { s, set, toast } = useStore(), w = s.washer, hold = holdOf(s), p2 = !pilotOnly(s)
  /* W-24.8: the theme comes from the app when it is passed in; on its own the page keeps it itself */
  const [lt, setLt] = useTheme(), th = theme || lt, setTh = (v) => { setLt(v); setTheme && setTheme(v) }
  const [cam, setCam] = useState(''), hours = w.hours || {}, [day, setDay] = useState('Mon'), [draft, setDraft] = useState(hours), hrDays = DAYS.filter((d) => (hours[d] || []).length)
  /* W-24.7, W-7.10: a request the team approves; it is written on the washer and on the team's record of the washer */
  const sendReq = (k, v, msg) => { set((p) => ({ washer: { ...p.washer, [k]: v }, washers: p.washers.map((x) => x.id === 'w1' ? { ...x, [k]: v } : x) })); setCam(''); toast(msg) }
  const [rev, setRev] = useState(''), [text, setText] = useState(''), [del, setDel] = useState(false), [word, setWord] = useState(''), [rules, setRules] = useState(false)
  const up = (patch) => set((p) => ({ washer: { ...p.washer, ...patch } }))
  /* W-12.9: below 4.5 after at least 20 ratings */
  const avg = w.simLow ? 4.4 : w.rating, count = w.simLow ? 22 : (w.ratings || w.jobs || 0), low = count >= 20 && avg < 4.5
  /* W-24.11: accepted jobs go back to the pool, same-day ones are flagged urgent to the team */
  const closeAccount = () => { const mine = s.requests.filter((r) => r.washerId === 'w1' && ['matched', 'enroute', 'arrived'].includes(r.status)), sameDay = mine.filter((r) => /^Today/.test(r.when || ''))
    set((p) => ({ washer: { ...p.washer, closing: true, closingAt: today(), online: false },
      requests: p.requests.map((r) => mine.some((m) => m.id === r.id) ? { ...r, status: 'matching', washerId: null, droppedBy: 'w1', since: Date.now(), excluded: [...(r.excluded || []), 'w1'], log: [...r.log, ['Washer asked to close their account: job back in the pool', 'Just now']] } : r),
      issues: [...sameDay.map((r, k) => ({ id: 'i' + (Date.now() + k), kind: 'Same-day job needs a washer', urgent: true, req: r.id, who: r.customer, note: `The washer asked to close their account. ${r.when} at ${r.address} is back in the pool.`, status: 'Open', ago: 'Just now' })), ...p.issues] }))
    setDel(false); setWord(''); toast('Closing requested. New offers have stopped.') }
  const sendRev = () => { if (rev === 'hold') up({ holdReview: { text: text.trim(), at: today() } }); else up({ lowNote: { text: text.trim(), at: today() } }); toast(rev === 'hold' ? 'Review requested. We acknowledge it within 1 business day.' : 'Sent. A person on the team reads it and replies.'); setRev(''); setText('') }
  return <Page w="1160px" title="Profile">
    <JobBar />
    <LicenseNotice />
    {/* W-24.11 */}
    {w.closing && <div className="card stack acct" style={{ '--g': '8px' }}><span className="row between"><b>Closing requested</b><Badge tone="warn">Closing</Badge></span><span className="small">Requested on {w.closingAt || today()}. New offers have stopped and your accepted jobs went back to the pool. Money you earned is still paid; your final payout and tax documents stay available.</span><Btn kind="sm line" style={{ alignSelf: 'start' }} onClick={() => { up({ closing: false }); toast('Your account stays open. Go online to get offers again.') }}>Keep my account</Btn></div>}
    {/* W-24.10 */}
    {hold && <div className="card stack acct" style={{ '--g': '10px' }}><span className="row between"><b>Your account is on hold</b><Badge tone="bad">On hold</Badge></span>
      <KV rows={[['Reason category', hold.why || 'Customer report under review'], ['What is restricted', hold.scope || 'New offers are hidden. Nothing else changes.'], ['Review status', w.holdReview ? 'Review requested' : hold.status || 'Under review by the team'], ['Date', hold.at || today()], ['Length', hold.len || '']]} />
      <span className="small">Earnings, tax documents and support stay available while your account is on hold.</span>
      {w.holdReview ? <span className="small muted">Review requested on {w.holdReview.at}. We acknowledge it within 1 business day and aim to decide within 5 business days. A person who did not make the first decision looks at it.</span> : <Btn kind="sm" style={{ alignSelf: 'start' }} onClick={() => setRev('hold')}>Ask for a review</Btn>}
      <span className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm ghost" to="w-earnings">Earnings and tax documents</Btn><Btn kind="sm ghost" to="help">Contact the team</Btn></span></div>}
    {/* E-29.6: the outcome of a review, with the reason */}{w.holdOutcome && <div className="banner" id="hold-outcome" role="status"><span><b>Your review was decided on {w.holdOutcome.at}: {w.holdOutcome.lift ? 'the hold was lifted' : 'the hold stays'}.</b> Reason: {w.holdOutcome.note}</span></div>}
{/* W-12.9 */}
    {low && <div className="card stack acct" style={{ '--g': '8px' }}><b>Your rating is below 4.5</b><span className="small">Your average is {avg} after {count} ratings. Someone from the team will get in touch to talk it through and see what would help.</span><span className="small">An account is never closed automatically. A person decides, and you can object.</span>{w.lowNote ? <span className="small muted">Your note was sent on {w.lowNote.at}.</span> : <Btn kind="sm line" style={{ alignSelf: 'start' }} onClick={() => setRev('low')}>Object or add context</Btn>}</div>}
    {/* W-24.8: photo, name, areas, weekly hours, jobs you take, kit and level, documents, payout account, rating, language and theme, help, legal, sign out */}
    <div className="cols2"><div className="stack">
    <div className="card stack" id="w-head" style={{ '--g': '10px' }}><div className="row"><Face id="w1" size={56} /><span className="grow"><b className="h2" style={{ display: 'block' }}>{w.name}</b><span className="muted xs" style={{ display: 'block' }}>Customers see: {w.name.split(' ')[0]} {w.name.split(' ').slice(-1)[0][0]}. and this photo</span><span className="muted small row" style={{ '--g': '4px' }}><Star size={14} fill="currentColor" />{avg} · {w.jobs} jobs</span></span><Badge tone={hold ? 'bad' : w.closing ? 'warn' : 'ok'}>{hold ? 'On hold' : w.closing ? 'Closing' : 'Approved'}</Badge></div>
      {/* W-24.7: a new photo waits for the team; customers keep seeing the current one */}
      {w.photoReq ? <span className="small" id="photo-pending"><Badge tone="warn">Waiting for approval</Badge> New photo sent on {w.photoReq.at}. Customers keep seeing the current one until our team approves.</span> : <Btn kind="sm line" icon={Camera} style={{ alignSelf: 'start' }} onClick={() => setCam('photo')}>Change photo</Btn>}</div>
    <NetNote id="net-line" />
    <NetGuard note={false}><Section title="Areas"><Chips multi options={AREAS} value={w.areas} onChange={(v) => up({ areas: v })} /></Section></NetGuard>
    {/* W-7.3 weekly hours (optional), W-7.6 the empty state */}
    {p2 && <NetGuard note={false}><Section title="Weekly hours" sub="Optional." action={<P2Tag />}><div className="card stack" id="w-hours" style={{ '--g': '10px' }}>
      {hrDays.length ? <div className="stack" id="hours-set" style={{ '--g': '2px' }}>{hrDays.map((d) => <span key={d} className="small"><b>{d}</b> · {hours[d].join(', ')}</span>)}</div> : <span className="small" id="hours-empty">No hours set: you get offers only while you are Online.</span>}
      <span className="eyebrow">Day</span><Chips options={DAYS} value={day} onChange={setDay} />
      <span className="eyebrow">Time windows on {day}</span><Chips multi options={WINDOWS} value={draft[day] || []} onChange={(v) => setDraft({ ...draft, [day]: v })} />
      <span className="muted xs">Customers see these windows as open. Accepted jobs show on your calendar.</span>
      <span className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm" disabled={JSON.stringify(draft) === JSON.stringify(hours)} onClick={() => { const clean = Object.fromEntries(Object.entries(draft).filter(([, v]) => v && v.length)); up({ hours: clean }); setDraft(clean); toast(Object.keys(clean).length ? 'Weekly hours saved.' : 'Hours cleared. You get offers only while you are Online.') }}>Save</Btn>{hrDays.length > 0 && <Btn kind="sm ghost" onClick={() => { up({ hours: {} }); setDraft({}); toast('Hours cleared. You get offers only while you are Online.') }}>Clear all</Btn>}</span></div></Section></NetGuard>}
    {/* W-7.2 maximum distance, W-7.5 services the washer takes */}
    <NetGuard note={false}><Section title="Jobs you take" sub="Offers outside these never reach you."><div className="card stack" style={{ '--g': '8px' }}><label className="row between small" htmlFor="max-miles"><b>Maximum distance</b><span className="num">{w.maxMiles || 10} mile{(w.maxMiles || 10) > 1 ? 's' : ''}</span></label><input id="max-miles" className="range" type="range" min="1" max="20" step="1" value={w.maxMiles || 10} onChange={(e) => up({ maxMiles: +e.target.value })} /><span className="muted xs">From 1 to 20 miles, measured from where you are when you are online. Each offer shows its distance.</span></div>
      <div className="list"><Row icon={Car} title="Quick exterior wash" sub="The base service. Always on." right={<Badge tone="ok">On</Badge>} /><Row icon={KeyRound} title="Interior add-ons" sub={w.noInterior ? 'Off: offers that include interior work don’t reach you.' : 'Quick interior and interior windows. Needs kit level 2.'} right={<Switch on={!w.noInterior} label="Take interior add-ons" onChange={(v) => { up({ noInterior: !v }); toast(v ? 'Interior jobs are on.' : 'Interior jobs are off. Those offers won’t reach you.') }} />} /></div></Section></NetGuard>
    <Section title="Kit level" sub="A higher level gets more jobs and bigger jobs."><div className="stack" style={{ '--g': '8px' }}>{[['Level 1', 'Quick exterior washes', 'Bucket and waterless kit'], ['Level 2', 'Washes with interior cleaning', 'Add a pressure washer and a vacuum'], ['Level 3', 'Every job, including full details', 'Add your own water and power']].map(([l, a, b], k) => <div key={l} className={'card row' + (k + 1 === w.level ? ' tint-mint' : '')}><span className="av" style={k + 1 > w.level ? { background: 'var(--surface-2)', color: 'var(--muted)' } : {}}>{k + 1}</span><span className="grow"><b style={{ display: 'block' }}>{l} · {a}</b><span className="muted small">{b}</span></span>{k + 1 === w.level && <Badge tone="mint">You</Badge>}</div>)}
      {/* W-7.10: a kit upgrade is sent with a photo; the team confirms the new level */}
      {p2 && w.level < 3 && (w.levelReq ? <span className="small" id="level-pending"><Badge tone="warn">Level {w.levelReq.from} → {w.levelReq.to} requested</Badge> Sent on {w.levelReq.at}. Our team confirms your new level. <P2Tag /></span> : <span className="row wrap" style={{ '--g': '8px' }}><Btn kind="sm line" icon={Upload} onClick={() => setCam('kit')}>Update my kit</Btn><P2Tag /></span>)}</div></Section>
    <Section title="Badges" sub="A badge opens jobs that need extra care. Jobs without it never show up for you."><div className="list">{[['sensitive', 'Sensitive surfaces', 'Fabric tops, matte paint, wrap, PPF and ceramic coating. Fabric cleaner, protectant and a soft brush in your kit.']].map(([k, t, d]) => <Row key={k} icon={ShieldCheck} title={t} sub={d} right={<Badge tone={(w.badges || []).includes(k) ? 'ok' : ''}>{(w.badges || []).includes(k) ? 'Earned' : 'Not yet'}</Badge>} />)}</div></Section>
    </div><div className="stack">
    <div className="list" id="w-docs"><Row icon={ShieldCheck} title="Documents" sub={`License expires ${new Date(w.licExp || '2029-08-12').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · background check clear · insurance confirmed`} /><Row icon={Landmark} title="Payout account" sub={`Bank account ending ${w.bankLast4 || '6612'}`} to="w-earnings" /></div>
    <Section title="Rating"><div className="card stack" id="w-rating" style={{ '--g': '8px' }}><span className="row" style={{ '--g': '8px', alignItems: 'baseline' }}><b className="h1 num">{avg}</b><Star size={18} fill="currentColor" /><span className="muted small">from {count} ratings · {w.jobs} jobs</span></span>
      {/* W-12.8: what customers mention most, with no names */}
      {p2 && <div className="stack" id="w-mentions" style={{ '--g': '8px' }}><span className="row wrap" style={{ '--g': '6px' }}><span className="eyebrow">What customers mention most</span><P2Tag /></span><div className="row wrap" style={{ '--g': '8px' }}>{['On time ×14', 'Spotless ×11', 'Friendly ×9'].map((c) => <span key={c} className="gtag">{c}</span>)}</div><span className="muted xs">Anonymous: no names and no single reviews.</span></div>}</div></Section>
    {/* W-32.7: the washer's own figures. For information only: nothing here limits offers */}
    {p2 && <Section title="Performance" action={<P2Tag />}><div className="card stack" id="w-perf" style={{ '--g': '8px' }}><KV rows={[['Offers accepted', '82% · no penalty, for your information'], ['Jobs completed', `${w.jobs} of ${w.jobs} accepted`], ['On time', `${Math.max(0, w.jobs - 2)} of ${w.jobs}`], ['Rating', `${avg} ★`]]} /><span className="muted xs">Rain and customer-caused low ratings aren’t counted.</span></div></Section>}
    {/* S-26.5 reminder while notifications are off, W-26.4 location */}
    <NetGuard note={false}><Section title="Notifications">{!w.push && <div className="banner warn"><BellRing size={18} />Turn on notifications to see offers faster. Texts still come.</div>}<MarketingCard title="Text me about earnings, campaigns and more!" sub="Bonuses, busy hours near you and new kinds of jobs." on={!!w.marketing} onChange={(v) => up({ marketing: v })} />
      <div className="list"><Row icon={BellRing} title="Job offers" sub="A notification and a text the moment a job comes up in your areas." right={<Switch on={!!w.push} label="Job offer notifications" onChange={async (v) => { if (v) await askPush(); up({ push: v }) }} />} /><Row icon={MapPin} title="Location" sub="Required to go online. Used only while you are online, for distance, arrival and finish checks. Inside a job you can mark arrival by hand." right={<Badge tone={w.locOk ? 'ok' : ''}>{w.locOk ? 'Allowed' : 'Not yet'}</Badge>} /></div></Section></NetGuard>
    <Section title="Appearance"><div className="card stack" id="w-appearance" style={{ '--g': '8px' }}><Seg options={[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]} value={th} onChange={setTh} /><span className="muted xs">System follows your phone. Your choice is kept on this device.</span></div>
      {p2 && <div className="list"><Row icon={Globe} title="Language" sub="English. Spanish comes next." right={<P2Tag />} /></div>}</Section>
    <div className="list" id="w-help"><Row icon={BookOpen} title="Wash guide" to="w-guide" /><Row icon={LifeBuoy} title="Contact the team" to="help" /></div>
    <div className="list" id="w-legal"><Row icon={Scale} title="Marketplace Rules" sub="Version 0.1, accepted Dec 17, 2026 · Draft, pending legal review" onClick={() => setRules(true)} chev /><Row icon={FileText} title="Legal" sub="Terms, privacy and your contractor agreement" to="terms" /></div>
    {/* S-1.6: a washer account can order a wash for its own car; W-24.8: sign out */}
    <div className="list" id="w-exit"><Row icon={Car} title="Book a wash for my car" sub="Same phone number: opens your customer side" to="book" /><Row icon={LogOut} title="Sign out" onClick={() => { set((p) => ({ signinRole: 'washer', washer: { ...p.washer, online: false, paused: false } })); toast('Signed out.'); go('signin') }} /></div>
    {!w.closing && <button type="button" className="btn sm ghost danger-t" style={{ alignSelf: 'start' }} onClick={() => setDel(true)}>Delete my account</button>}
    <div className="card flat stack" style={{ '--g': '10px' }}><span className="eyebrow">Prototype</span>
      <label className="row between small"><b>Simulate account hold</b><Switch on={!!w.hold} label="Simulate account hold" onChange={(v) => up(v ? { hold: { why: 'Customer report under review', scope: 'New offers are hidden. Jobs you already accepted are checked one by one with you.', status: 'Under review by the team', at: today() } } : { hold: false, holdReview: undefined })} /></label>
      <label className="row between small"><b>Simulate a rating below 4.5</b><Switch on={!!w.simLow} label="Simulate a rating below 4.5" onChange={(v) => up({ simLow: v, lowNote: undefined })} /></label></div>
    </div></div>
    {/* W-24.7 new profile photo, W-7.10 kit photo: both go to the team */}
    <Sheet net open={!!cam} onClose={() => setCam('')} title={cam === 'kit' ? 'Update my kit' : 'New profile photo'}>
      {cam === 'kit' ? <><span className="small">Level {w.level} → {w.level + 1}: {w.level === 1 ? 'show your pressure washer and vacuum.' : 'show your own water and power.'}</span><GuidedCam id="kit-photo" tip="Your whole kit in one photo, laid out" onShot={() => sendReq('levelReq', { from: w.level, to: w.level + 1, at: today() }, 'Sent. Our team confirms your new level.')} /></>
        : <GuidedCam id="new-photo" facing="user" tip="Face the camera. Plain background, no hat or sunglasses." onShot={() => sendReq('photoReq', { at: today(), status: 'pending' }, 'New photo sent. Customers keep seeing the current one until our team approves.')} />}
      <Btn kind="ghost" onClick={() => setCam('')}>Cancel</Btn></Sheet>
    <Sheet net open={!!rev} onClose={() => setRev('')} title={rev === 'hold' ? 'Ask for a review' : 'Object or add context'}><p className="muted small">{rev === 'hold' ? 'Tell us what happened in your own words. You can add facts, corrections or anything we should look at.' : 'Tell us anything that explains the ratings, or why you disagree.'} A person reads it.</p>
      <textarea id="rev-text" className="input" rows={4} placeholder="Your explanation" value={text} onChange={(e) => setText(e.target.value)} />
      {rev === 'hold' && <span className="muted xs">We acknowledge your request within 1 business day and aim to decide within 5 business days.</span>}
      <Btn disabled={text.trim().length < 4} onClick={sendRev}>{rev === 'hold' ? 'Send review request' : 'Send to the team'}</Btn><Btn kind="ghost" onClick={() => setRev('')}>Cancel</Btn></Sheet>
    <Sheet net open={del} onClose={() => { setDel(false); setWord('') }} title="Delete my account"><ul className="plain small"><li>New offers stop at once.</li><li>Jobs you accepted go back to the pool. Same-day jobs are flagged as urgent to the team.</li><li>Money you already earned is still paid.</li><li>Your final payout and tax documents stay available.</li><li>Financial records we must keep by law are kept (washer financial records: 8 years). Your other personal data is deleted.</li></ul>
      <Field label="Type DELETE to confirm"><Input id="del-confirm" autoComplete="off" autoCapitalize="characters" placeholder="DELETE" value={word} onChange={(e) => setWord(e.target.value)} /></Field>
      <Btn kind="danger" disabled={word.trim() !== 'DELETE'} onClick={closeAccount}>Delete my account</Btn><Btn kind="ghost" onClick={() => { setDel(false); setWord('') }}>Keep my account</Btn></Sheet>
    <Sheet open={rules} onClose={() => setRules(false)} title="Marketplace Rules"><span className="row wrap" style={{ '--g': '6px' }}><Badge tone="warn">Draft, pending legal review</Badge><Badge>Version 0.1 · accepted Dec 17, 2026</Badge></span>
      <ol className="rules">{RULES.map(([t, d]) => <li key={t}><b>{t}</b><span className="muted small">{d}</span></li>)}</ol>
      <span className="muted xs">A summary. The full text is shared before you accept a new version; your legal rights and earned pay stay protected.</span></Sheet>
  </Page>
}
const GUIDE = [['Take 4 before photos', 'Front, back, left and right: one photo of each side. Do this before you touch the car.'], ['Wheels first', 'Spray the wheels and scrub them with the wheel mitt. Brake dust scratches paint, so wheel tools stay on wheels.'], ['Soap the first half', 'Wipe off loose dust with a damp towel. Spray the front half and work it into a lather with the wash mitt.'], ['Squeegee from the top down', 'Roof first, then the windows, then the panels. Water runs down, so always start high.'], ['Clean the windows', 'Use a glass towel on the windows and mirrors of that half. No streaks.'], ['Do the other half', 'Same order on the back half: soap, lather, squeegee from the top down, then the windows.'], ['Dry with microfiber', 'Go over the whole car with clean, dry towels. Check door handles, mirrors and the lower panels.'], ['Finish the tires', 'Wipe the tires with the wheel towel and apply tire shine.'], ['Take 4 after photos', 'Same four sides as before. The customer gets these with the receipt, and the job is added to your earnings.']]
const BRING = [['Spray bottle', 'Filled with waterless wash solution'], ['Microfiber wash mitt', 'For the body'], ['Plastic squeegee', 'For roof, glass and panels'], ['6 to 7 clean microfiber towels', 'A fresh side for each panel'], ['2 glass towels', 'Windows and mirrors only'], ['Wheel mitt and wheel towel', 'Never use these on paint'], ['Tire shine', 'For the last step'], ['Spray wax', 'Only for the wax add-on']]
export function Guide() {
  return <Page w="760px" back="w-profile" title={<><span className="muted">How to do a</span> Quick Exterior Wash.</>} sub="A waterless hand wash of the outside. Follow the steps in this order every time.">
    <JobBar />
    <div className="row wrap gtags" style={{ '--g': '8px' }}>{['About 30 minutes', 'No hose, no power', 'Outside only'].map((t) => <span key={t} className="gtag">{t}</span>)}</div>
    <Section title="What to bring"><div className="bring">{BRING.map(([t, d]) => <div key={t} className="card flat"><b>{t}</b><span className="muted xs">{d}</span></div>)}</div>
      <span className="muted xs">A waterless wash starter kit costs about $44 and covers most of this list.</span></Section>
    <Section title="The steps"><div className="stack" style={{ '--g': '10px' }}>{GUIDE.map(([t, d], k) => <div key={t} className="card row top"><span className="av">{k + 1}</span><span className="grow"><b style={{ display: 'block' }}>{t}</b><span className="muted small">{d}</span></span>{(k === 0 || k === 8) && <Camera size={18} className="muted" />}</div>)}</div></Section>
    <div className="banner warn"><AlertTriangle size={18} /><span>Never wash a car parked on a public street. Very muddy, sandy or salty car? Do not start a waterless wash: message us. Outside only: do not open the car unless the job includes the inside.</span></div>
  </Page>
}
