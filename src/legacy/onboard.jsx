/* Washer onboarding: application (phone first, guided ID + selfie + kit photos, signed agreement),
   application status with FCRA two-step rejection, washer sign-in hand-off, first-login setup (profile + Stripe payouts),
   and the license-expiry reminder. Everything is a sample: no photo leaves the device, no check really runs. */
import { Camera, Check, X, RotateCcw, ScanFace, ScanLine, IdCard, Sun, Smartphone, ShieldCheck, Lock, FileText, Landmark, Bell, MapPin, ArrowRight, Info, CircleCheck, CircleX, Hourglass, Clock, AlertTriangle, Play, Plus, ChevronDown, Wallet, Sparkles, User, Image as ImageIcon, ScanBarcode, Mail, Building2, Settings, Upload, Pencil, CameraOff } from 'lucide-react'
import React, { useState, useEffect, useRef } from 'react'
import { Btn, Badge, Field, Input, Chips, Row, KV, Section, Empty, Sheet, Face, Phase2, P2Tag, NetGuard } from '@/components/ui'
import { A, go } from '@/lib/router'
import { useStore } from '@/store/use-store'
import { typePhone } from '@/lib/format'
import { BRAND } from '@/config/brand'
import { AREAS } from '@/config/pilot'
import { pilotOnly } from '@/config/phases'
import { Page } from '@/components/layout/page'
import { askPush, LegalBody } from './customer'

const VER = '2026-12-15'
/* Marketplace Rules acceptance: summary of the draft rules (v0.1), one sentence per section */
const RULES_VER = '0.1-draft-2026-12-17'
const RULES_TEXT = 'I have reviewed and agree to the Washer Marketplace Rules, including account review and appeal procedures. I understand that applicable legal rights and lawful earnings remain protected.'
const RULES = [
  ['Offer autonomy and accepted jobs', 'You choose when to go online and which offers to accept; for a job you accept, honor the scope, price and appointment or tell support promptly.'],
  ['Eligibility, identity and permissions', 'Use only your own account and keep your information and required documents accurate and current.'],
  ['Service and safety', 'Respect the confirmed package, the customer’s property and local rules; you may stop unsafe or unlawful work and report it.'],
  ['Service evidence and privacy', 'Record truthful job status and before and after photos, and use customer information only for the job.'],
  ['Respect and prohibited conduct', 'Treat customers, washers and support staff with respect; threats, harassment, discrimination, theft, fraud and deliberate damage are prohibited.'],
  ['Complaints and service correction', 'A complaint, refund or low rating alone is not a finding against you; we look at the evidence and ask for your account of events.'],
  ['Account actions and proportionality', 'Any action on your account is based on verified facts and kept to the necessary scope and time; permanent deactivation is never automatic.'],
  ['Written notice and review', 'We tell you the reason, scope and date of a restriction in writing, and you can ask for a review by a person who did not make the first decision.'],
  ['Earnings, tax records and rights while restricted', 'A restriction does not forfeit lawfully owed earnings or tips, and you keep access to payment information, tax documents and support.'],
  ['Updates and acceptance', 'We give notice of material changes, apply them going forward, and the rules never waive your statutory rights.'],
]
/* W-6.1: application number shown to the applicant and the team */
const newAppNo = () => 'WC-A-' + (10000 + Math.floor(Math.random() * 90000))
/* W-6.5: no vehicle (bike or public transit) = kit Level 1 only */
const noCar = (d) => !!(d && d.ride && d.ride !== 'My own car')
const sameName = (a, b) => (a || '').trim().replace(/\s+/g, ' ').toLowerCase() === (b || '').trim().replace(/\s+/g, ' ').toLowerCase()
const digits = (x) => (x || '').replace(/\D/g, '')
export const fmtPhone = (x) => { const d = digits(x).slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : x || '' }
const fmtDate = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const addDays = (n, from = Date.now()) => new Date(from + n * 86400000)
const first = (n) => (n || '').trim().split(' ')[0] || 'there'
const shortN = (n) => { const p = (n || '').trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '' }

/* one place for the application record */
export function useWapp() {
  const { s, set, toast } = useStore(), w = s.wapp ? { ...s.wapp, session: s.wapp.session !== false && !!s.wapp.verified } : {}
  const put = (patch) => set((p) => { const cur = p.wapp || {}; return { wapp: { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) } } })
  const consent = (keys, extra = {}) => put((cur) => ({ consents: { ...(cur.consents || {}), ...Object.fromEntries(keys.map((k) => [k, { at: new Date().toISOString(), ver: VER, ...extra }])) } }))
  const data = w.data || {}
  const upd = (k) => (v) => put((cur) => ({ data: { ...(cur.data || {}), [k]: v && v.target ? v.target.value : v } }))
  return { s, set, toast, w, put, consent, data, upd }
}

/* ---------- small pictures ---------- */
const CardArt = ({ side = 'front', state }) => <svg viewBox="0 0 160 100" className={'idart ' + (state || '')} aria-hidden="true">
  <rect x="2" y="2" width="156" height="96" rx="10" fill="#EAF1F8" stroke="#B9C7D6" />
  {side === 'front' ? <><rect x="12" y="22" width="38" height="48" rx="5" fill="#C9D6E3" /><circle cx="31" cy="40" r="9" fill="#9DB0C4" /><path d="M17 66c3-9 9-12 14-12s11 3 14 12z" fill="#9DB0C4" />
    <rect x="12" y="9" width="70" height="7" rx="3" fill="#3B6FB6" /><rect x="60" y="26" width="80" height="6" rx="3" fill="#7C8B9C" /><rect x="60" y="38" width="62" height="5" rx="2.5" fill="#A5B2C0" /><rect x="60" y="49" width="70" height="5" rx="2.5" fill="#A5B2C0" /><rect x="60" y="60" width="44" height="5" rx="2.5" fill="#A5B2C0" /><rect x="12" y="78" width="128" height="6" rx="3" fill="#C9D6E3" /></>
    : <><rect x="12" y="14" width="136" height="22" rx="3" fill="#7C8B9C" /><g fill="#4A5868">{Array.from({ length: 30 }).map((_, i) => <rect key={i} x={14 + i * 4.4} y="56" width={i % 3 ? 1.6 : 3} height="30" />)}</g><rect x="12" y="44" width="90" height="5" rx="2.5" fill="#A5B2C0" /></>}
</svg>
const Corners = () => <><i className="cn tl" /><i className="cn tr" /><i className="cn bl" /><i className="cn br" /></>
const Checks = ({ rows }) => <ul className="qchecks">{rows.map(([l, ok]) => <li key={l} className={ok ? 'ok' : 'bad'}>{ok ? <CircleCheck size={18} /> : <CircleX size={18} />}{l}</li>)}</ul>
const Spinner = ({ label }) => <div className="qcheck-wait" role="status"><span className="spin" aria-hidden="true" />{label}</div>

/* ---------- camera: live in-page viewfinder when the browser allows it, else the phone's camera app or the photo library ---------- */
/* photos are shrunk to ~720 px JPEG so a whole application fits in the prototype's local storage */
export const readImage = (file, max = 720) => new Promise((res) => {
  const r = new FileReader(); r.onerror = () => res(null)
  r.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.72)) }; img.onerror = () => res(r.result); img.src = r.result }
  r.readAsDataURL(file) })
function LiveCam({ facing = 'environment', shape = 'card', onShot, onFail }) {
  const v = useRef(null), [ready, setReady] = useState(false)
  useEffect(() => { let stream, dead = false
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || !window.isSecureContext) { onFail('This page can’t use the camera here.'); return }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false })
      .then((s) => { if (dead) return s.getTracks().forEach((t) => t.stop()); stream = s; v.current.srcObject = s; v.current.play().catch(() => {}); setReady(true) })
      .catch((e) => onFail(e && e.name === 'NotAllowedError' ? 'Camera access was not allowed.' : 'No camera found on this device.'))
    return () => { dead = true; stream && stream.getTracks().forEach((t) => t.stop()) } }, [])
  const snap = () => { const el = v.current, w = el.videoWidth, h = el.videoHeight; if (!w) return; const k = Math.min(1, 720 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k)
    const g = c.getContext('2d'); if (facing === 'user') { g.translate(c.width, 0); g.scale(-1, 1) } g.drawImage(el, 0, 0, c.width, c.height); onShot(c.toDataURL('image/jpeg', 0.72)) }
  return <div className={'viewfinder live ' + shape}><video ref={v} playsInline muted autoPlay className={facing === 'user' ? 'mirror' : ''} />
    {shape === 'card' ? <span className="cardguide"><Corners /></span> : shape === 'face' ? <span className="ovalguide hollow" /> : null}
    {!ready && <span className="camwait">Opening the camera…</span>}
    <button type="button" className="shutter" aria-label="Take photo" disabled={!ready} onClick={snap} /></div>
}
/* the three ways in: live camera, phone camera app, photo library */
function Shoot({ id, facing = 'environment', shape = 'card', art, onShot, sample }) {
  const { s, set, toast } = useStore()
  const [live, setLive] = useState(true), [why, setWhy] = useState(''), [off, setOff] = useState(false)
  const pick = async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) onShot(await readImage(f)) }
  /* W-26.1 (Phase 2): say why before the first camera use, then the system prompt; a clear "Camera is off" state. Hidden with "Pilot only" */
  const gate = !pilotOnly(s) && !s.camOk, denied = !pilotOnly(s) && (off || /not allowed/.test(why))
  return <>
    {gate ? <CamGate onGo={() => set({ camOk: true })} onDeny={() => { set({ camOk: true }); setLive(false); setOff(true) }} />
      : denied ? <div id="cam-off" className="card flat stack cam-gate" style={{ '--g': '8px' }}><span className="row between"><span className="row" style={{ '--g': '8px' }}><CameraOff size={20} /><b>Camera is off</b></span><P2Tag /></span>
        <span className="small muted">This page isn’t allowed to use your camera. Turn it on in your phone’s settings, or upload a photo you already have.</span>
        <div className="row wrap" style={{ '--g': '8px' }}><button type="button" className="btn sm" onClick={() => toast('Sample: opens your phone’s settings')}><Settings size={16} />Open settings</button><label className="btn sm line" htmlFor={id + '-lib'}><Upload size={16} />Upload a photo instead</label></div></div>
      : live ? <LiveCam facing={facing} shape={shape} onShot={onShot} onFail={(m) => { setLive(false); setWhy(m) }} />
      : <div className={'viewfinder' + (shape === 'face' ? ' face' : '')}>{art}{shape === 'card' && <Corners />}</div>}
    {!gate && !denied && !live && why && <span className="muted xs">{why} Pick a photo instead, or open the camera app. (The iPhone simulator has no camera: pick a photo or use the sample.)</span>}
    <div className="row wrap" style={{ '--g': '8px' }}>
      <label className={'btn grow' + (live ? ' line' : '')}><ImageIcon size={18} />Choose a photo<input id={id + '-lib'} type="file" accept="image/*" hidden onChange={pick} /></label>
      <label className="btn line grow"><Camera size={18} />{live ? 'Camera app' : 'Open the camera'}<input id={id} type="file" accept="image/*" capture={facing} hidden onChange={pick} /></label></div>
    {sample && <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={() => onShot(sample)}>Sample: use a sample photo</button>}
  </>
}
/* W-26.1: the explanation that comes before the phone's own permission prompt */
export function CamGate({ onGo, onDeny }) {
  return <div id="cam-gate" className="card flat stack cam-gate" style={{ '--g': '8px' }}><span className="row between"><span className="row" style={{ '--g': '8px' }}><Camera size={20} /><b>We need your camera</b></span><P2Tag /></span>
    <span className="small">You take your ID, selfie, kit and job photos with it. Your phone asks for permission next.</span>
    <ul className="tips"><li><Lock size={18} />Photos stay with your application</li><li><Camera size={18} />The camera is on only while you take a photo</li></ul>
    <Btn kind="block" onClick={onGo}>Continue</Btn>
    {onDeny && <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={onDeny}>Sample: camera access is denied</button>}</div>
}
const Shot = ({ src, art }) => src ? <img className="shotimg" src={src} alt="" /> : art

/* ---------- guided ID capture: front photo + barcode on the back (T5), quality check, read-back confirmation ---------- */
const ID_TIPS = [[Smartphone, 'Lay it flat on a dark surface'], [Sun, 'Bright light, no glare or flash spots'], [ScanLine, 'All four corners inside the frame'], [Camera, 'Hold still until the text is sharp']]
const SCAN_TIPS = [[ScanBarcode, 'Fill the frame with the barcode'], [Sun, 'No glare on the barcode'], [Camera, 'Hold still: it reads on its own']]
const ID_READ = { dob: 'Mar 4, 1994', exp: 'Aug 12, 2029', no: 'D1234567' }
const BarArt = ({ state }) => <svg viewBox="0 0 240 84" className={'barart ' + (state || '')} aria-hidden="true"><rect x="1" y="1" width="238" height="82" rx="8" fill="#fff" stroke="#B9C7D6" /><g fill="#1E2630">{Array.from({ length: 66 }).map((_, i) => <rect key={i} x={10 + i * 3.35} y="10" width={i % 5 === 0 ? 2.4 : i % 3 ? 1.1 : 1.8} height="64" opacity={(i * 7) % 4 ? 1 : 0.55} />)}</g></svg>
export function IdCapture({ value, onChange, name, compact }) {
  const [open, setOpen] = useState(null), [phase, setPhase] = useState('guide'), [tries, setTries] = useState(0), [fix, setFix] = useState(null)
  const v = value || {}, side = open
  const got = (img) => { setPhase('check'); setTimeout(() => { onChange({ ...v, [side]: 'ok', [side + 'Img']: img, ...(side === 'back' ? { backHow: 'photo' } : {}), confirmed: false }); setPhase('ok') }, 1100) }
  /* T5: reading the barcode (PDF417 or QR) on the back */
  const scan = (good) => { setPhase('scanning'); setTimeout(() => { if (good) { onChange({ ...v, back: 'ok', backHow: 'barcode', backImg: null, confirmed: false }); setPhase('read') } else { setTries((n) => n + 1); setPhase('noread') } }, 1200) }
  const close = () => { setOpen(null); setPhase('guide') }
  const both = v.front === 'ok' && v.back === 'ok', bar = v.backHow === 'barcode'
  const label = { front: 'Front of your ID', back: 'Back of your ID' }
  const who = v.name || name || 'Maria Gomez', dob = v.dob || ID_READ.dob, exp = v.expText || ID_READ.exp
  const openSlot = (k) => { setOpen(k); setTries(0); setPhase(k === 'back' ? (v.back === 'bad' ? 'bad' : v.backHow === 'photo' ? 'guide' : 'scan') : v[k] === 'bad' ? 'bad' : 'guide') }
  return <div className="stack" style={{ '--g': '12px' }}>
    <div className="grid" style={{ '--min': '140px', '--g': '10px' }}>{['front', 'back'].map((k) => <button key={k} type="button" className={'idslot ' + (v[k] || '')} onClick={() => openSlot(k)} aria-label={(v[k] === 'ok' ? 'Retake ' : 'Take ') + label[k].toLowerCase()}>
      {v[k] ? (k === 'back' && bar ? <BarArt state="ok" /> : <Shot src={v[k + 'Img']} art={<CardArt side={k} state={v[k]} />} />) : <span className="stack center" style={{ '--g': '6px' }}>{k === 'back' ? <ScanBarcode size={24} /> : <IdCard size={24} />}{label[k]}<span className="idslot-sub">{k === 'back' ? 'Scan the barcode' : 'Take a photo'}</span></span>}
      {v[k] === 'ok' && <em className="ok"><Check size={13} />{k === 'back' && bar ? 'Barcode read' : 'Readable'}</em>}{v[k] === 'bad' && <em className="bad"><X size={13} />Retake</em>}</button>)}</div>
    {!both && <span id="id-how" className="muted small">A photo of the front, then the barcode on the back. We read your name, date of birth and expiry from the barcode.</span>}
    {both && !v.confirmed && !fix && <div id="id-read" className="card stack tint-sky" style={{ '--g': '10px' }}><span className="row between wrap" style={{ '--g': '8px' }}><b>Check what we read from your ID</b><Badge tone={bar ? 'ok' : ''}>{bar ? 'From the barcode' : 'From your photos'}</Badge></span>
      <KV rows={[['Name', who], ['Date of birth', dob], ['Expires', exp], ['ID number', ID_READ.no], ['Issued by', 'California']]} />
      {bar ? <span id="id-match" className="row small" style={{ '--g': '6px' }}><CircleCheck size={16} />Photo and barcode match</span> : <span id="id-hand" className="row small" style={{ '--g': '6px' }}><Info size={16} />No barcode read: our team checks the back by hand.</span>}
      <span className="muted xs">Sample: the real app reads these from {bar ? 'the barcode and compares them with the front photo' : 'your photos'}.</span>
      <div className="row wrap"><Btn kind="sm" onClick={() => onChange({ ...v, confirmed: true, exp: '2029-08-12' })}>Looks right</Btn><Btn kind="sm line" onClick={() => setFix({ name: who, dob, exp })}>Fix it</Btn></div></div>}
    {/* T5: "Fix it" = correct the three fields by hand, or scan again */}
    {both && !v.confirmed && fix && <div id="id-fix" className="card stack" style={{ '--g': '10px' }}><b>Fix what we read</b>
      <Field label="Name on the ID"><Input id="id-fix-name" autoCapitalize="words" value={fix.name} onChange={(e) => setFix({ ...fix, name: e.target.value })} /></Field>
      <Field label="Date of birth"><Input id="id-fix-dob" value={fix.dob} onChange={(e) => setFix({ ...fix, dob: e.target.value })} /></Field>
      <Field label="Expires"><Input id="id-fix-exp" value={fix.exp} onChange={(e) => setFix({ ...fix, exp: e.target.value })} /></Field>
      <span className="muted xs">Our team compares what you change with the photo of your ID.</span>
      <div className="row wrap"><Btn kind="sm" disabled={fix.name.trim().length < 3 || !fix.dob.trim() || !fix.exp.trim()} onClick={() => { onChange({ ...v, name: fix.name.trim(), dob: fix.dob.trim(), expText: fix.exp.trim(), edited: true, confirmed: true, exp: '2029-08-12' }); setFix(null) }}>Save</Btn>
        <Btn kind="sm line" icon={RotateCcw} onClick={() => { setFix(null); onChange({ ...v, back: null, backImg: null, backHow: null, confirmed: false }); setOpen('back'); setTries(0); setPhase('scan') }}>Scan again</Btn>
        <Btn kind="sm ghost" onClick={() => { setFix(null); onChange({ ...v, front: null, back: null, frontImg: null, backImg: null, backHow: null, confirmed: false }) }}>Start over</Btn></div></div>}
    {both && v.confirmed && <div className="banner ok"><Check size={18} /><span>ID checked: {who}, expires {exp}.{v.edited ? ' Our team checks your changes.' : ''}{compact ? '' : ' We remind you 30 days before it expires.'}</span></div>}
    <Sheet open={!!open} onClose={close} title={open === 'back' && /^(scan|scanning|read|noread)$/.test(phase) ? 'Scan the back of your ID' : open ? label[open] : ''}>
      {/* T5: barcode scan states */}
      {(phase === 'scan' || phase === 'noread') && <>
        <div id="id-scan" className="viewfinder scanbox"><BarArt /><span className="scanframe"><Corners /><i className="scanline" /></span></div>
        <span className="small">We read your name, date of birth and expiry from the barcode.</span>
        {phase === 'noread' && <div id="id-noread" className="banner warn"><AlertTriangle size={18} /><span><b>We couldn’t read the barcode.</b> {tries >= 2 ? 'Can’t read it? Take a photo of the back instead: our team checks it by hand.' : 'Move closer, avoid glare and try again.'}</span></div>}
        <ul className="tips">{SCAN_TIPS.map(([I, x]) => <li key={x}><I size={18} />{x}</li>)}</ul>
        <Btn kind="block" icon={ScanBarcode} onClick={() => scan(true)}>Sample: scan a sample barcode</Btn>
        <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={() => scan(false)}>Sample: a barcode that can’t be read</button>
        <button type="button" id="id-photo-instead" className={'btn block ob-wrap ' + (tries >= 2 ? '' : 'line')} onClick={() => setPhase('guide')}>Can’t scan? Take a photo of the back instead</button></>}
      {phase === 'scanning' && <Spinner label="Scanning…" />}
      {phase === 'read' && <><div className="viewfinder scanbox ok"><BarArt state="ok" /></div>
        <Checks rows={[['Barcode read', true], ['Name, date of birth and expiry found', true]]} />
        <Btn kind="block" onClick={close}>Use this scan</Btn>
        <Btn kind="line block" icon={RotateCcw} onClick={() => setPhase('scan')}>Scan again</Btn></>}
      {phase === 'guide' && <>
        <Shoot key={side + '-shoot'} id={'cap-' + side} art={<CardArt side={side || 'front'} />} onShot={got} sample={'samples/id-' + (side || 'front') + '.jpg'} />
        <ul className="tips">{ID_TIPS.map(([I, t]) => <li key={t}><I size={18} />{t}</li>)}</ul>
        <div className="examples" aria-label="Examples">{[['good', 'Sharp'], ['blur', 'Blurry'], ['glare', 'Glare'], ['cut', 'Cut off']].map(([k, l]) => <span key={k} className={'ex ' + k}><span className="exi"><CardArt side={side || 'front'} /></span><b>{k === 'good' ? <Check size={12} /> : <X size={12} />}{l}</b></span>)}</div>
        {side === 'back' && <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={() => setPhase('scan')}>Scan the barcode instead</button>}</>}
      {phase === 'check' && <Spinner label="Checking your photo…" />}
      {phase === 'bad' && <><div className="viewfinder bad"><Shot src={v[side + 'Img']} art={<CardArt side={side} state="bad" />} /><span className="glare" /></div>
        <Checks rows={[['Sharp', true], ['All four corners', true], ['No glare', false], ['Text readable', false]]} />
        <div className="banner warn"><AlertTriangle size={18} /><span><b>We can’t read it.</b> A light reflection covers the name and number. Tilt the card a little or move away from the lamp, then try again.</span></div>
        <Btn kind="block" icon={RotateCcw} onClick={() => setPhase('guide')}>Retake</Btn></>}
      {phase === 'ok' && <><div className="viewfinder ok"><Shot src={v[side + 'Img']} art={<CardArt side={side} state="ok" />} /></div>
        <Checks rows={[['Sharp', true], ['All four corners', true], ['No glare', true], ['Text readable', true]]} />
        <Btn kind="block" onClick={close}>Use this photo</Btn>
        <Btn kind="line block" icon={RotateCcw} onClick={() => setPhase('guide')}>Retake</Btn>
        <button type="button" className="btn sm ghost" style={{ alignSelf: 'center' }} onClick={() => { onChange({ ...v, [side]: 'bad', confirmed: false }); setPhase('bad') }}>Sample: show a photo that can’t be read</button></>}
    </Sheet>
  </div>
}

/* ---------- guided selfie ---------- */
const SELFIE_TIPS = [[ScanFace, 'Face the camera, eyes open'], [Sun, 'Bright, even light on your face'], [X, 'No hat, sunglasses or mask'], [User, 'Only you in the photo']]
export const Avatar = ({ src, size = 72 }) => src ? <img className="avatar" src={src} alt="" style={{ width: size, height: size }} /> : <Face id="w9" size={size} />
function SelfieCapture({ value, img, onChange, consented, name }) {
  const [open, setOpen] = useState(false), [phase, setPhase] = useState('guide'), [pic, setPic] = useState(null)
  const got = (src) => { setPic(src); setPhase('check'); setTimeout(() => { setPhase('ok'); onChange('ok', src) }, 1200) }
  const face = (src) => <span className="ovalguide">{src ? <img src={src} alt="" /> : <Face id="w9" size={120} />}</span>
  return <>
    {value === 'ok' ? <div className="card row"><Avatar src={img} /><span className="grow"><b style={{ display: 'block' }}>Selfie checked</b><span className="muted small">Customers see {shortN(name) || 'you'} and this photo when you’re on the way.</span></span><button type="button" className="btn sm ghost" onClick={() => { setOpen(true); setPhase('guide') }}><RotateCcw size={15} />Retake</button></div>
      : <button type="button" className="selfieslot" disabled={!consented} onClick={() => { setOpen(true); setPhase('guide') }}><span className="oval"><ScanFace size={30} /></span><b>Take your selfie</b><span className="muted small">{consented ? 'About 10 seconds' : 'Tick the box above first'}</span></button>}
    <Sheet open={open} onClose={() => setOpen(false)} title="Your selfie">
      {phase === 'guide' && <><Shoot key="selfie-shoot" id="cap-selfie" facing="user" shape="face" art={face(null)} onShot={got} sample="samples/selfie.jpg" />
        <ul className="tips">{SELFIE_TIPS.map(([I, t]) => <li key={t}><I size={18} />{t}</li>)}</ul></>}
      {phase === 'check' && <Spinner label="Checking your selfie…" />}
      {phase === 'ok' && <><div className="viewfinder face ok">{face(pic || img)}</div>
        <Checks rows={[['Face found', true], ['Eyes open, nothing covering your face', true], ['Matches the photo on your ID', true]]} />
        <span className="muted xs">Sample: the real check runs at the ID provider.</span>
        <Btn kind="block" onClick={() => setOpen(false)}>Use this photo</Btn>
        <Btn kind="line block" icon={RotateCcw} onClick={() => setPhase('guide')}>Retake</Btn></>}
    </Sheet>
  </>
}

/* ---------- level: what a level means, demo style ---------- */
const LEVEL_NAMES = ['Hand wash kit', 'Power kit', 'Detailing setup']
const LEVEL_JOBS = ['Quick exterior washes', 'Washes with interior cleaning', 'Every job, including full details']
export function LevelCard({ lvl, final, capped }) {
  return <div className="card stack" style={{ '--g': '10px' }}>
    <span className="eyebrow">{final ? 'Your kit level' : 'Suggested kit level'}</span>
    <ol className="levels">{LEVEL_NAMES.map((n, k) => <li key={n} className={k + 1 === lvl ? 'on' : k + 1 < lvl ? 'in' : ''}><span className="lvdot">{k + 1 <= lvl ? <Check size={14} /> : k + 1}</span><span><b>Level {k + 1}: {n}</b><span className="muted small">{LEVEL_JOBS[k]}</span></span></li>)}</ol>
    <span className="small muted">Your level decides which jobs you are offered: each level also gets the jobs of the levels below it. {final ? '' : 'Our team confirms it when they review your application.'}</span>
    {capped && <div className="banner"><Info size={18} /><span>You told us you travel by bike or public transit. Without a vehicle, washers are approved for Level 1 only.</span></div>}
    {lvl < 3 && !capped && <div className="card tint-mint stack" style={{ '--g': '4px' }}><b>Want more jobs and higher pay?</b><span className="small">{lvl === 1 ? 'Add a pressure washer and a vacuum to reach Level 2.' : 'Bring your own water and power to reach Level 3.'} When we have equipment discounts from partners, we share them with you.</span></div>}
  </div>
}

/* ---------- kit photos: one prompt per item, by kit level ---------- */
const KITS = [['Bucket and waterless kit', 'Quick exterior hand washes', 1], ['Pressure washer and vacuum', 'Washes with interior cleaning', 2], ['Own water and power, full details', 'Every job, including full details', 3]]
const KIT_SLOTS = [['all', 'Whole kit', 'Lay everything out, one photo', 1], ['sprays', 'Sprays', 'Sprays and soaps, labels facing the camera', 1], ['towels', 'Towels', 'Towels, mitts and brushes: clean ones, spread out', 1], ['pw', 'Pressure washer', 'The whole machine and the hose', 2], ['vac', 'Vacuum', 'With its attachments', 2], ['water', 'Water and power', 'Tank, generator or inverter', 3]]
const levelOf = (kit) => (KITS.find((k) => k[0] === kit) || [, , 1])[2]
/* KIT: the demo's photo grid. Labelled tiles: a filled one shows the photo, a missing one is an empty frame */
function KitPhotos({ kit, value: raw, onChange }) {
  const value = raw || {}, lvl = levelOf(kit), slots = KIT_SLOTS.filter((x) => x[3] <= lvl), extras = value.extras || []
  const [open, setOpen] = useState(null)
  const set1 = (k, src) => { if (k === 'extra') onChange({ ...value, extras: [...extras, src] }); else onChange({ ...value, [k]: src }); setOpen(null) }
  const slot = KIT_SLOTS.find((x) => x[0] === open)
  const pic = (src) => typeof src === 'string' ? <img src={src} alt="" /> : <span className="kt-ph"><Sparkles size={22} /></span>
  return <div className="stack" style={{ '--g': '10px' }}>
    <div id="ap-kitgrid" className="kt-grid">
      {slots.map(([k, l]) => value[k] ? <div key={k} className="kt-tile done" data-slot={k}><button type="button" className="kt-shot" aria-label={'Retake: ' + l} onClick={() => setOpen(k)}>{pic(value[k])}</button><small>{l}</small><button type="button" className="kt-x" aria-label={'Remove ' + l} onClick={() => onChange({ ...value, [k]: null })}><X size={14} /></button></div>
        : <button key={k} type="button" className="kt-tile kitadd" data-slot={k} onClick={() => setOpen(k)}><Camera size={18} /><span>{l}</span></button>)}
      {extras.map((src, n) => <div key={'x' + n} className="kt-tile done"><span className="kt-shot">{pic(src)}</span><small>Extra {n + 1}</small><button type="button" className="kt-x" aria-label={'Remove extra photo ' + (n + 1)} onClick={() => onChange({ ...value, extras: extras.filter((_, j) => j !== n) })}><X size={14} /></button></div>)}
      {slots.length + extras.length < 8 && <button type="button" className="kt-tile kitadd more" data-slot="extra" onClick={() => setOpen('extra')}><Plus size={18} /><span>Add photo</span></button>}</div>
    <span id="ap-kitcount" className="muted xs">{slots.filter(([k]) => value[k]).length} of {slots.length} required · up to 8 photos</span>
    <Sheet open={!!open} onClose={() => setOpen(null)} title={open === 'extra' ? 'Another kit photo' : slot ? slot[1] : ''}>
      {open && <><span className="muted small">{open === 'extra' ? 'Anything that shows what you work with.' : slot[2] + '.'}</span>
        <Shoot key={open} id={'kit-' + open} shape="kit" art={<span className="kitpic big"><Sparkles size={30} /></span>} onShot={(src) => set1(open, src)} sample="samples/kit.jpg" /></>}
    </Sheet>
  </div>
}
/* the level suggestion, short, under the grid */
const LevelLine = ({ lvl, capped }) => <div id="ap-level" className="card flat stack" style={{ '--g': '2px' }}><span className="eyebrow">Suggested kit level</span><b>Level {lvl}: {LEVEL_NAMES[lvl - 1]}</b><span className="muted small">{LEVEL_JOBS[lvl - 1]}. {capped ? 'Without a vehicle, washers are approved for Level 1 only.' : 'Our team confirms it when they review your application.'}</span></div>

/* ---------- areas: the demo's 23 Bay Area cities, "All Bay Area" selects every one; stored as an array of names ---------- */
const BAY = ['San Francisco', 'Daly City', 'South San Francisco', 'San Mateo', 'Redwood City', 'Woodside', 'Menlo Park', 'Atherton', 'Palo Alto', 'Los Altos', 'Mountain View', 'Sunnyvale', 'Cupertino', 'Santa Clara', 'San Jose', 'Campbell', 'Los Gatos', 'Milpitas', 'Fremont', 'Hayward', 'Oakland', 'Berkeley', 'Walnut Creek']
const PILOT_AREAS = ['Palo Alto', 'Redwood City']
function AreaPick({ value, onChange, note = true }) {
  const all = BAY.every((c) => value.includes(c)), tog = (c) => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c])
  return <>
    <div className="row wrap" style={{ '--g': '8px' }}>
      <button type="button" id="ap-allbay" aria-pressed={all} className={'chip' + (all ? ' on' : '')} onClick={() => onChange(all ? [] : [...BAY])}>{all && <Check size={15} />}All Bay Area</button>
      {BAY.map((c) => { const on = value.includes(c); return <button key={c} type="button" aria-pressed={on} className={'chip' + (on ? ' on' : '')} onClick={() => tog(c)}>{on && <Check size={15} />}{c}</button> })}</div>
    {note && <span id="ap-pilot" className="muted small">We’re starting in {PILOT_AREAS.join(' and ')}: only these two areas have jobs today. You’ll get offers in other areas as we open them.</span>}
  </>
}

const AGREEMENT = [
  'You are an independent contractor, not an employee. You choose when you work and which offers you accept.',
  'You bring and pay for your own tools, products and transport, and you are responsible for the quality of your work.',
  'You pay your own taxes. Stripe sends you a 1099 form for what you earn.',
  'You take before and after photos on every job. Customers see them and WashCarts keeps them as a record.',
  'Customers see your first name, last initial and profile photo.',
  'You are 18 or older and allowed to work in the US.',
]

/* S-25.1: what the "Washer Terms" and "Read the full agreement" sheets show (placeholder outline) */
const WASHER_TERMS = [
  ['Independent contractor', AGREEMENT[0]],
  ['Your tools and your work', AGREEMENT[1]],
  ['Taxes', AGREEMENT[2]],
  ['Job photos', AGREEMENT[3]],
  ['What customers see', AGREEMENT[4]],
  ['Eligibility', AGREEMENT[5]],
  ['Background check', 'After conditional approval a background check runs with your written authorization, and again once a year.'],
  ['Payouts', 'Earnings are paid through Stripe to the bank account you connect.'],
  ['Marketplace Rules', 'Account reviews, restrictions and appeals follow the Washer Marketplace Rules.'],
]

/* ---------- application ---------- */
export function Apply() {
  const { s, set, toast, w, put, consent, data: d, upd } = useWapp()
  const submitted = w.status && w.status !== 'draft'
  const [i, setI] = useState(0)
  const [ph, setPh] = useState(w.phone || ''), [stage, setStage] = useState(w.verified ? 2 : 0), [code, setCode] = useState(''), [ck, setCk] = useState({ terms: false, sms: false, mkt: false }), [dup, setDup] = useState(false)
  const [ret, setRet] = useState(false), [biz, setBiz] = useState(false), [no, setNo] = useState(false), [why, setWhy] = useState(''), [legal, setLegal] = useState(null)
  /* S-25.1: consent links open the text in a sheet, so the applicant stays on the step */
  const legalIn = (k) => (e) => { e.preventDefault(); setLegal(k) }
  const [sign, setSign] = useState(''), [age, setAge] = useState(false), [tax, setTax] = useState(false), [ic, setIc] = useState(false), [ssn, setSsn] = useState(''), [bio, setBio] = useState(!!(w.consents || {}).biometric), [rules, setRules] = useState(false), [rulesOpen, setRulesOpen] = useState(false), [ssnLeft, setSsnLeft] = useState(false)
  useEffect(() => { if (w.status === 'draft' && i > 0 && !ret) put({ step: Math.min(i, 10) }) }, [i])
  if (w.verified && !w.session) return <Page narrow title="Sign in to continue" sub={`There’s an application for ${w.phone}. Sign in with a code to continue it.`}><Btn onClick={() => { set({ signinRole: 'washer' }); go('signin') }}>Sign in</Btn></Page>
  if (submitted) return <Page narrow title="You’ve already applied" sub="Your application is with our team."><Btn to="w-status">See your application</Btn></Page>
  if (biz && !pilotOnly(s)) return <BizApply onBack={() => setBiz(false)} />
  const kitLvl = levelOf(d.kit), lvl = noCar(d) ? 1 : kitLvl, signOk = sign.trim().length > 2 && sameName(sign, d.name)
  /* the tax boxes and the number live only in this visit: coming back straight to Agreements goes through the tax step again */
  const taxOk = tax && ic && ssnOk(ssn)
  const kitDone = KIT_SLOTS.filter((x) => x[3] <= kitLvl).every(([k]) => (d.kitPics || {})[k])
  const sendCode = () => { const n = digits(ph); if ((s.apps || []).some((a) => digits(a.phone) === n && a.id !== w.appId)) { setDup(true); return } setDup(false); setStage(1) }
  const verify = () => { put({ phone: fmtPhone(ph), verified: true, session: true, status: 'draft', startedAt: w.startedAt || Date.now() }); consent(['terms', 'privacy', 'notice', 'sms'].concat(ck.mkt ? ['marketing'] : [])); setStage(2); setI(2) }
  const steps = [
    { t: 'Be a Washer', s: 'Apply to be a washer. We text you when there is a job near you, and you accept the ones you want.', ok: true, cta: w.status === 'draft' ? 'Start over' : 'Start', body: <>
      {w.status === 'draft' && (w.step || 0) > 1 && <div className="card tint-mint row"><span className="grow"><b style={{ display: 'block' }}>Continue your application</b><span className="small">You stopped at step {w.step + 1} of 11. Everything you entered is saved.</span></span><Btn kind="sm" onClick={() => setI(w.step === 9 && !taxOk ? 8 : w.step)}>Continue</Btn></div>}
      {/* INTRO: the demo's simple first screen; no pay figure on a public page */}
      <div id="ap-example" className="card stack" style={{ '--g': '4px' }}><span className="eyebrow">Example job</span><b className="h3">Quick Exterior Wash</b><span className="muted small">A car near you · about 25 to 30 minutes</span></div>
      <span id="ap-needs" className="muted small">About 10 minutes · you’ll need your ID, a selfie and photos of your kit.</span>
      <Btn kind="line sm" to="w-guide" icon={Play} style={{ alignSelf: 'start' }}>See how a job works</Btn>
      {/* W-6.15 (Phase 2): one reminder by email after 48 hours; washers get no routine texts */}
      <Phase2 block><span className="muted small">If you stop halfway, we email you one reminder after 48 hours.</span>
        <div id="ap-remind" className="card flat stack ob-mail" style={{ '--g': '6px' }} aria-label="Preview of the reminder email"><span className="row" style={{ '--g': '8px' }}><Mail size={16} /><span className="muted xs">Email preview · sent once, 48 hours after you stop</span></span>
          <b>Your {BRAND.name} application is saved</b>
          <span className="small">Hi {first(d.name) === 'there' ? 'Luis' : first(d.name)}, you started an application to wash with {BRAND.name} and stopped at step {w.status === 'draft' && w.step ? w.step + 1 : 5} of 11. Everything you entered is saved. It takes a few more minutes to finish.</span>
          <span className="btn sm ob-fake">Continue my application</span>
          <span className="muted xs">We send this once. No more reminders after it.</span></div></Phase2></> },
    { t: 'Your mobile number', s: 'Job offers and updates come by text. We check the number with a code.', ok: !!w.verified, hideCta: !w.verified, body: <>
      {stage === 0 && <>
        <Field label="Mobile number" err={dup ? 'This number already has an application.' : ''}><Input id="ap-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(650) 555-0123" value={ph} onChange={(e) => { setPh(typePhone(e.target.value)); setDup(false) }} /></Field>
        {dup && <div className="banner"><Info size={18} /><span>One application per number. <a className="lnk" href="#signin" onClick={() => set({ signinRole: 'washer' })}>Sign in</a> to see where it is.</span></div>}
        <label className="check"><input id="ck-terms" type="checkbox" checked={ck.terms} onChange={(e) => setCk({ ...ck, terms: e.target.checked })} /><span>I agree to the <a className="lnk" href="#terms" onClick={legalIn('terms')}>Washer Terms</a> and <a className="lnk" href="#privacy" onClick={legalIn('privacy')}>Privacy Policy</a>.</span></label>
        <label className="check"><input id="ck-sms" type="checkbox" checked={ck.sms} onChange={(e) => setCk({ ...ck, sms: e.target.checked })} /><span>Text me sign-in codes, job offers and job updates at this number. Message and data rates may apply. Reply STOP to stop, HELP for help.</span></label>
        <label className="check"><input id="ck-mkt" type="checkbox" checked={ck.mkt} onChange={(e) => setCk({ ...ck, mkt: e.target.checked })} /><span>Also text me about bonuses and busy hours. Optional, up to 4 a month.</span></label>
        <span className="muted xs">California residents: see our <a className="lnk" href="#privacy" onClick={legalIn('privacy')}>notice at collection</a> for what we collect and why.</span>
        <NetGuard id="net-line"><Btn kind="block" disabled={digits(ph).length < 10 || !ck.terms || !ck.sms} onClick={sendCode}>Text me a code</Btn></NetGuard></>}
      {stage === 1 && <>
        <Field label={`6-digit code sent to ${ph}`} hint="Sample: any 6 digits work. No text is sent."><Input id="ap-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(digits(e.target.value).slice(0, 6))} style={{ letterSpacing: '.3em', fontSize: '1.3rem', maxWidth: 220 }} /></Field>
        <NetGuard id="net-line"><Btn kind="block" disabled={code.length < 6} onClick={verify}>Verify</Btn></NetGuard><button type="button" className="btn sm ghost" style={{ alignSelf: 'start' }} onClick={() => setStage(0)}>Use a different number</button></>}
      {stage === 2 && <div className="banner ok"><Check size={18} />{w.phone} is verified. Sign in with it later.</div>}</> },
    { t: 'About you', s: 'Use the name on your ID.', ok: (d.name || '').trim().length > 2 && /^\S+@\S+\.\S+$/.test((d.email || '').trim()), body: <>
      <Field label="Full legal name"><Input id="ap-name" autoComplete="name" autoCapitalize="words" value={d.name || ''} onChange={upd('name')} /></Field>
      <Field label="Email" hint="We email you about your background check, including if it doesn’t go through, plus payout summaries."><Input id="ap-email" type="email" inputMode="email" autoComplete="email" value={d.email || ''} onChange={upd('email')} /></Field></> },
    { t: 'Where can you work?', s: 'Pick every area you can get to. You only receive jobs in these areas.', ok: (d.areas || []).length > 0, body: <AreaPick value={d.areas || []} onChange={upd('areas')} /> },
    { t: 'Your experience and kit', s: 'This decides which jobs we send you.', ok: d.exp && d.kit, body: <>
      <span className="eyebrow">Have you washed cars for money before?</span><Chips options={['Yes, at a car wash', 'Yes, on my own', 'No, I’m new to this']} value={d.exp || ''} onChange={upd('exp')} />
      <Field label="What do you usually charge for an exterior wash?" hint="We’re required to ask. It doesn’t set what customers pay or what you’re paid; prices are set per service group."><Input id="ap-price" inputMode="numeric" placeholder="$" value={d.usual || ''} onChange={upd('usual')} /></Field>
      <span className="eyebrow">What do you work with?</span>
      <div className="stack" style={{ '--g': '8px' }}>{KITS.map(([k, sub, n]) => <button key={k} type="button" className={'card tap row' + (d.kit === k ? ' sel' : '')} aria-pressed={d.kit === k} onClick={() => upd('kit')(k)}><span className="grow"><b style={{ display: 'block' }}>{k}</b><span className="muted small">{sub}</span></span><Badge tone={d.kit === k ? 'mint' : ''}>Level {n}</Badge></button>)}</div>
      {/* W-6.16 / W-18.6 (Later): business application path */}
      <Phase2 later block><button type="button" id="ap-shop" className="card tap row ob-shop" onClick={() => setBiz(true)}><Building2 size={20} /><span className="grow"><b style={{ display: 'block' }}>I run a detail shop</b><span className="muted small">Mobile detailers and detail shops apply as a business.</span></span><ArrowRight size={18} /></button></Phase2></> },
    { t: 'How do you get to jobs?', s: 'And your insurance.', ok: d.ride && (d.ride !== 'My own car' || d.ins) && d.bizIns, body: <>
      <Chips options={['My own car', 'Bike or public transit']} value={d.ride || ''} onChange={upd('ride')} />
      {d.ride === 'My own car' && <label className="check"><input id="ap-ins" type="checkbox" checked={!!d.ins} onChange={(e) => upd('ins')(e.target.checked)} />I confirm that the car I drive to jobs has auto insurance.</label>}
      {d.ride && <label className="check"><input id="ap-bizins" type="checkbox" checked={!!d.bizIns} onChange={(e) => upd('bizIns')(e.target.checked)} />I am responsible for my own business insurance for the work I do.</label>}
      {d.ride === 'My own car' && <span className="muted small">Next you add your driver’s license.</span>}
      {/* W-6.5: no vehicle = Level 1 only, ID still required */}
      {noCar(d) && <div id="ap-nocar" className="banner"><Info size={18} /><span><b>Without a vehicle you can be approved for kit Level 1 only</b> (hand wash kit, quick exterior washes). You still need a photo ID: next you add a state ID or driver’s license.</span></div>}</> },
    { t: d.ride === 'My own car' ? 'Your driver’s license' : 'Your ID', s: 'Every applicant needs an identity document. A photo of the front and the barcode on the back. The photo must be sharp and readable: if we can’t read it, we ask you to retake it.', ok: !!(d.id || {}).confirmed, body: <IdCapture value={d.id} onChange={upd('id')} name={d.name} /> },
    { t: 'Your selfie', s: 'Customers see this photo before you arrive, and check it’s you at the car. We also match it to your ID photo.', ok: d.selfie === 'ok' && bio, body: <>
      <label className="check"><input id="ap-bio" type="checkbox" checked={bio} onChange={(e) => { setBio(e.target.checked); if (e.target.checked) consent(['biometric']) }} /><span>I agree that {BRAND.name} and its ID check provider compare my selfie with my ID photo to confirm it’s me. The face data is deleted after the check; the photo stays on my profile.</span></label>
      <SelfieCapture value={d.selfie} img={d.selfieImg} onChange={(v, src) => put((cur) => ({ data: { ...(cur.data || {}), selfie: v, selfieImg: src } }))} consented={bio} name={d.name} /></> },
    /* TAX-SIMPLE (18 Dec 2026): the demo's simple screen: two boxes and the number. Everything else moved to "Agreements" */
    { t: 'Taxes and payout', s: 'You work for yourself, like a rideshare driver. ' + BRAND.name + ' sends you jobs.', ok: taxOk, body: <>
      <label className="check"><input id="ap-tax" type="checkbox" checked={tax} onChange={(e) => setTax(e.target.checked)} />I understand that I pay my own taxes on what I earn with {BRAND.name}.</label>
      <label className="check"><input id="ap-ic" type="checkbox" checked={ic} onChange={(e) => setIc(e.target.checked)} />I am an independent contractor. I am responsible for my own insurance, tools, products and the quality of my work.</label>
      <Field label="Social Security number" hint={`Goes straight to our check provider and Stripe. ${BRAND.name} keeps only the last 4 digits.`}><Input id="ap-ssn" type="password" inputMode="numeric" autoComplete="off" placeholder="9 digits" value={ssn} onChange={(e) => setSsn(digits(e.target.value).slice(0, 9))} onBlur={() => setSsnLeft(true)} style={{ letterSpacing: '.2em' }} /></Field>
      {/* W-6.9: 9 digits and not an impossible pattern */}
      {ssn.length === 9 && !ssnOk(ssn) ? <small id="ap-ssn-err" className="err" role="alert">That doesn’t look like a valid Social Security number. Check the digits.</small> : ssnLeft && ssn.length > 0 && ssn.length < 9 ? <small id="ap-ssn-err" className="err" role="alert">A Social Security number has 9 digits. You entered {ssn.length}.</small> : null}</> },
    /* AGREEMENTS-STEP: agreement summary, Marketplace Rules, 18+ statement and typed signature, wording and ids unchanged */
    { t: 'Agreements', s: 'Read it, then sign with your name.', ok: rules && age && signOk, body: <>
      <div className="card flat stack" style={{ '--g': '8px' }}><b>Independent contractor agreement · version {VER}</b><ul className="agree">{AGREEMENT.map((a) => <li key={a}>{a}</li>)}</ul><a className="lnk small" href="#terms" onClick={legalIn('agreement')}>Read the full agreement</a></div>
      {/* Marketplace Rules acceptance: required, unchecked by default, stored with its own version */}
      <label className="check"><input id="ap-rules" type="checkbox" checked={rules} onChange={(e) => setRules(e.target.checked)} /><span id="ap-rules-text">I have reviewed and agree to the <a className="lnk" href="#rules" onClick={(e) => { e.preventDefault(); setRulesOpen(true) }}>Washer Marketplace Rules</a>, including account review and appeal procedures. I understand that applicable legal rights and lawful earnings remain protected.</span></label>
      <Sheet open={rulesOpen} onClose={() => setRulesOpen(false)} title="Washer Marketplace Rules">
        <span><Badge tone="warn">Draft, pending legal review</Badge></span>
        <span className="muted small">Summary of version 0.1. The full rules are shared before the pilot starts.</span>
        <ol className="ob-rules">{RULES.map(([t, x]) => <li key={t}><b>{t}</b><span className="small muted">{x}</span></li>)}</ol>
        <Btn kind="block" onClick={() => setRulesOpen(false)}>Close</Btn></Sheet>
      <label className="check"><input id="ap-age" type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} />I am 18 or older and allowed to work in the US.</label>
      {/* W-6.3 */}
      <span id="ap-age-why" className="muted xs">Why we ask: you must be an adult to sign this agreement and work with {BRAND.name}. Our background-check provider verifies your date of birth.</span>
      <Field label="Type your full name to sign" hint={d.name ? `Exactly as above: ${d.name}` : ''}><Input id="ap-sign" autoComplete="off" autoCapitalize="words" value={sign} onChange={(e) => setSign(e.target.value)} /></Field>
      {/* W-6.8: typed signature must match the name entered */}
      {sign.trim().length > 2 && !signOk && <small id="ap-sign-err" className="err" role="alert">This doesn’t match the name you entered. Type it exactly: {d.name}</small>}
      {/* W-25.2 (Later): not agreeing keeps the application a draft and asks why */}
      {w.declined && !pilotOnly(s) && <div id="ap-declined" className="banner"><Info size={18} /><span>You told us you don’t agree{w.declined.why ? <>: “{w.declined.why}”</> : ''}. Your application is saved as a draft. You can come back and sign any time; our team may contact you about your reason.</span></div>}
      <Phase2 later block><button type="button" id="ap-disagree" className="lnk small ob-lnk" onClick={() => setNo(true)}>I don’t agree</button></Phase2>
      <Sheet open={no} onClose={() => setNo(false)} title="We can’t finish your application without the agreement">
        <span className="small">The agreement is what lets you take jobs through {BRAND.name}. Without it your application stays a draft: nothing is sent, and everything you entered is saved.</span>
        <label className="field"><span>Tell us why (optional)</span><textarea id="ap-why" className="input ob-area" rows={3} maxLength={300} placeholder="For example: I have a question about insurance" value={why} onChange={(e) => setWhy(e.target.value)} /><small className="muted xs">Our team reads this and may contact you.</small></label>
        <Btn kind="block" onClick={() => { put({ declined: { at: Date.now(), why: why.trim() } }); setNo(false); toast('Saved. Your application stays a draft.') }}>Keep my draft and send this</Btn>
        <Btn kind="line block" onClick={() => setNo(false)}>Back to the agreement</Btn></Sheet></> },
    { t: 'Show us your kit', s: `Take photos of your products and tools. For Level ${kitLvl} we need these ${KIT_SLOTS.filter((x) => x[3] <= kitLvl).length}. This is the last step: sending them sends your application.`, ok: kitDone, cta: 'Send photos', body: <>
      <KitPhotos kit={d.kit} value={d.kitPics} onChange={upd('kitPics')} />
      {kitDone && <LevelLine lvl={lvl} capped={noCar(d) && kitLvl > 1} />}
      {/* W-6.11 (Phase 2): review screen with Edit links, opened from here; "Send photos" still sends straight away */}
      <Phase2 block><span className="muted small">Review your answers before you send: a summary of every section with an Edit link.</span>
        <button type="button" id="ap-review" className="btn sm line" style={{ alignSelf: 'start' }} disabled={!kitDone} onClick={() => { setI(REVIEW); window.scrollTo(0, 0) }}>Review your application</button></Phase2></> },
  ]
  /* W-6.11: one card per section; Edit opens that step filled in and comes back here */
  const REVIEW = steps.length, sent = (k) => !!(w.consents || {})[k]
  const edit = (k) => { setRet(true); setI(k); window.scrollTo(0, 0) }
  const sections = [
    [1, 'Mobile number', [['Number', w.phone], ['Status', 'Verified']], false],
    [2, 'About you', [['Name', d.name], ['Email', d.email]]],
    [3, 'Where you work', [['Areas', (d.areas || []).length === BAY.length ? 'All Bay Area' : (d.areas || []).join(', ')]]],
    [4, 'Experience and kit', [['Experience', d.exp], ['Kit', d.kit], ['Usual price', d.usual ? '$' + String(d.usual).replace(/^\$/, '') : '']]],
    [5, 'Getting to jobs', [['Transport', d.ride], ['Auto insurance', d.ride === 'My own car' ? (d.ins ? 'Confirmed' : 'Missing') : ''], ['Business insurance', d.bizIns ? 'My responsibility, confirmed' : 'Missing']]],
    [6, d.ride === 'My own car' ? 'Driver’s license' : 'ID', [['Status', (d.id || {}).confirmed ? 'Checked' : 'Missing'], ['Back', (d.id || {}).backHow === 'barcode' ? 'Barcode read' : (d.id || {}).back ? 'Photo' : ''], ['Expires', (d.id || {}).confirmed ? (d.id || {}).expText || ID_READ.exp : '']]],
    [7, 'Selfie', [['Status', d.selfie === 'ok' ? 'Checked, matches your ID' : 'Missing']]],
    [8, 'Taxes and payout', [['Tax statements', taxOk || d.ssnLast4 ? 'Confirmed' : 'Missing'], ['Social Security number', (ssnOk(ssn) ? digits(ssn).slice(-4) : d.ssnLast4) ? '••• •• ' + (ssnOk(ssn) ? digits(ssn).slice(-4) : d.ssnLast4) : '']]],
    [9, 'Agreements', [['Agreement', sent('contractor') ? 'Signed, version ' + VER : 'Not signed'], ['Marketplace Rules', sent('marketplace_rules') ? 'Accepted' : 'Not accepted']]],
    [10, 'Kit photos', [['Photos', Object.entries(d.kitPics || {}).filter(([k, x]) => k !== 'extras' && x).length + ((d.kitPics || {}).extras || []).length + ' photos'], ['Suggested level', 'Level ' + lvl + ': ' + LEVEL_NAMES[lvl - 1]]]],
  ]
  const review = { t: 'Review your application', s: 'Check each section. Edit opens that step with your answers filled in and brings you back here.', ok: kitDone && steps.slice(1, 8).every((x) => x.ok) && sent('contractor') && sent('marketplace_rules'), cta: 'Send my application', body: <>
    <span><P2Tag /></span>
    <div id="ap-review-list" className="stack" style={{ '--g': '10px' }}>{sections.map(([k, title, rows, can]) => <div key={k} className="card flat stack ob-rev" data-step={k} style={{ '--g': '6px' }}><span className="row between"><b>{title}</b>{can !== false && <button type="button" className="btn sm ghost" aria-label={'Edit ' + title} onClick={() => edit(k)}><Pencil size={14} />Edit</button>}</span><KV rows={rows} /></div>)}</div>
    <span className="muted xs">Sending your application sends everything above to our team.</span></> }
  const st = i === REVIEW ? review : steps[i]
  const next = () => {
    if (i === 8) put((cur) => ({ data: { ...(cur.data || {}), ssnLast4: digits(ssn).slice(-4) } }))
    if (i === 9) { consent(['contractor', 'taxes'], { signature: sign.trim() }); consent(['marketplace_rules'], { ver: RULES_VER }); put({ declined: null }) }
    /* W-6.11: an edit opened from the review goes back to the review */
    if (ret && i < REVIEW) { setRet(false); return setI(REVIEW) }
    if (i < steps.length - 1) return setI(i + 1)
    const appId = w.appId || 'a' + Date.now(), appNo = w.appNo || newAppNo()
    put({ status: 'review', step: steps.length, declined: null, submittedAt: Date.now(), appId, appNo, level: null, suggested: lvl, reason: null })
    set((p) => ({ apps: [{ id: appId, appNo, noCar: noCar(d), copy: !!d.copy, name: d.name, ago: 'Just now', status: 'New', phone: w.phone, email: d.email || '–', areas: (d.areas || []).join(', '), exp: d.exp, kit: d.kit, ride: d.ride, suggested: lvl, idChecked: true, selfie: true, kitPhotos: Object.entries(d.kitPics || {}).filter(([k, x]) => k !== 'extras' && x).length + ((d.kitPics || {}).extras || []).length, history: w.history || [] }, ...(p.apps || []).filter((a) => a.id !== appId)] }))
    go('w-status')
  }
  return <div className="page narrow stack" style={{ '--g': '20px' }}>
    <div className="row"><button className="btn icon" aria-label="Back" style={{ marginLeft: -10 }} onClick={() => ret ? (setRet(false), setI(REVIEW)) : i ? setI(i === 2 && w.verified ? 0 : i - 1) : go('home')}>←</button><div className="steps grow">{steps.concat(i === REVIEW ? [review] : []).map((_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}</div><span className="muted xs num">{i + 1}/{steps.length + (i === REVIEW ? 1 : 0)}</span></div>
    <form className="stack" onSubmit={(e) => { e.preventDefault(); st.ok && next() }}>
      <div><h1 className="h1">{st.t}</h1>{st.s && <p className="muted" style={{ marginTop: 6 }}>{st.s}</p>}</div>
      {st.body}
      {/* S-26.6: each step is saved as you go, so the step button waits for the connection; what is typed stays */}
      {!st.hideCta && <NetGuard id="net-line"><button className="btn block" disabled={!st.ok} onClick={i === 0 && w.status === 'draft' ? () => { put({ data: {}, step: 1 }) } : undefined}>{ret && i < REVIEW ? 'Save and back to review' : st.cta || 'Continue'}</button></NetGuard>}
    </form>
    {/* S-25.1: the legal texts, in a sheet */}
    <Sheet open={!!legal} onClose={() => setLegal(null)} title={legal === 'privacy' ? 'Privacy Policy' : legal === 'terms' ? 'Washer Terms' : 'Independent contractor agreement'}>
      <span><Badge tone="warn">Draft, pending legal review</Badge></span>
      {legal === 'privacy' ? <><p className="muted small">Placeholder outline. The final text needs legal review before launch.</p><LegalBody kind="privacy" /></>
        : <><span className="muted small">{legal === 'terms' ? 'Summary of the terms for washers' : 'Summary of the agreement'}, version {VER}. The full text is shared before the pilot starts.</span>
          <ol id="ap-legal" className="ob-rules">{WASHER_TERMS.map(([a, x]) => <li key={a}><b>{a}</b><span className="small muted">{x}</span></li>)}</ol></>}
      <Btn kind="block" onClick={() => setLegal(null)}>Back to my application</Btn></Sheet>
  </div>
}

/* ---------- W-6.16 / W-18.6 (Later): business application for mobile detailers and detail shops ---------- */
const BIZ_SERVICES = ['Exterior wash', 'Interior cleaning', 'Full detail', 'Paint correction', 'Ceramic coating']
export function BizApply({ onBack }) {
  const { s, set } = useStore()
  const [b, setB] = useState({ type: '', name: '', areas: [], reg: '', ins: false, carrier: '', services: [], contact: '', phone: '', email: '' }), [done, setDone] = useState(null)
  const u = (k) => (v) => setB((p) => ({ ...p, [k]: v && v.target ? (v.target.type === 'checkbox' ? v.target.checked : v.target.value) : v }))
  const ok = b.type && b.name.trim().length > 1 && b.areas.length > 0 && b.reg.trim().length > 3 && b.ins && b.services.length > 0 && b.contact.trim().length > 2 && digits(b.phone).length === 10 && /^\S+@\S+\.\S+$/.test(b.email.trim())
  const send = () => { const no = 'WC-B-' + (10000 + Math.floor(Math.random() * 90000)), rec = { id: 'b' + Date.now(), appNo: no, ...b, name: b.name.trim(), areas: b.areas.join(', '), status: 'New', ago: 'Just now' }
    set((p) => ({ bizApps: [rec, ...(p.bizApps || [])] })); setDone(rec) }
  if (done) return <Page narrow title={<><span className="muted">Thanks!</span> We review it.</>}>
    <span><P2Tag later /></span>
    <div id="biz-done" className="card tint-sky stack" style={{ '--g': '6px' }}><b>We received the application for {done.name}</b><span className="small">Our team reviews business applications by hand and emails {done.email} with the next step.</span></div>
    <div className="card flat row between"><span className="muted small">Application number</span><b className="num">{done.appNo}</b></div>
    <Btn kind="line" to="home">Back to home</Btn></Page>
  return <div className="page narrow stack" style={{ '--g': '20px' }}>
    <div className="row"><button className="btn icon" aria-label="Back" style={{ marginLeft: -10 }} onClick={onBack || (() => go('w-apply'))}>←</button><span className="grow" /><P2Tag later /></div>
    <form id="biz-form" className="stack" onSubmit={(e) => { e.preventDefault(); ok && send() }}>
      <div><h1 className="h1">Apply as a business</h1><p className="muted" style={{ marginTop: 6 }}>For mobile detailers and detail shops. Our team reviews every business application.</p></div>
      <span className="eyebrow">What kind of business?</span><Chips options={['Mobile detailer', 'Detail shop']} value={b.type} onChange={u('type')} />
      <Field label="Business name"><Input id="biz-name" autoComplete="organization" value={b.name} onChange={u('name')} /></Field>
      <span className="eyebrow">{b.type === 'Detail shop' ? 'Where is your shop, and where do customers come from?' : 'Service area'}</span>
      <AreaPick value={b.areas} onChange={u('areas')} note={false} />
      <Field label="Business registration number" hint="Your state or city business license number."><Input id="biz-reg" autoComplete="off" value={b.reg} onChange={u('reg')} /></Field>
      <label className="check"><input id="biz-ins" type="checkbox" checked={b.ins} onChange={u('ins')} />My business carries its own liability insurance for the work we do.</label>
      <Field label="Insurance carrier (optional)" hint="Our team asks for the certificate during review."><Input id="biz-carrier" value={b.carrier} onChange={u('carrier')} /></Field>
      <span className="eyebrow">Services you offer</span><Chips multi options={BIZ_SERVICES} value={b.services} onChange={u('services')} />
      <span className="eyebrow">Contact</span>
      <Field label="Contact name"><Input id="biz-contact" autoComplete="name" autoCapitalize="words" value={b.contact} onChange={u('contact')} /></Field>
      <Field label="Mobile number"><Input id="biz-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(650) 555-0123" value={b.phone} onChange={(e) => u('phone')(typePhone(e.target.value))} /></Field>
      <Field label="Email"><Input id="biz-email" type="email" inputMode="email" autoComplete="email" value={b.email} onChange={u('email')} /></Field>
      <NetGuard id="net-line"><button className="btn block" disabled={!ok}>Send business application</button></NetGuard>
    </form>
  </div>
}

/* ---------- application status ---------- */
const STAGES = [['sent', 'Sent'], ['review', 'Team review'], ['conditional', 'Conditional approval'], ['check', 'Background check'], ['approved', 'Approved']]
/* W-6.9: reject numbers that can't be a Social Security number (000/666/9xx area, 00 group, 0000 serial) */
const ssnOk = (v) => { const x = String(v).replace(/\D/g, ''); return x.length === 9 && !/^(000|666|9)/.test(x) && x.slice(3, 5) !== '00' && x.slice(5) !== '0000' }
const REASONS = ['We couldn’t verify your ID', 'Your kit isn’t enough for our jobs yet', 'We don’t have jobs in your areas yet', 'Something else']
function StatusDots({ status, onPick }) {
  const at = status === 'approved' ? 4 : status === 'check' || status === 'preadverse' || (status === 'rejected') ? 3 : status === 'conditional' ? 2 : 1
  const fail = status === 'rejected' || status === 'preadverse'
  return <ol className="tracker" style={{ gridTemplateColumns: 'repeat(5,minmax(0,1fr))' }} aria-label="Application status">{STAGES.map(([k, l], n) => { const on = n < at || (n === 4 && at === 4), now = n === at && !(n === 4 && at === 4)
    return <li key={k} className={(on ? 'on' : now ? 'now' : '') + (now && fail ? ' fail' : '')}><button type="button" className="tk-btn" aria-label={'Prototype: show ' + l} onClick={() => onPick(k)}><span className="tk-dot">{on && <Check size={12} strokeWidth={3} />}{now && fail && <X size={12} strokeWidth={3} />}</span><span className="tk-l">{l}</span></button></li> })}</ol>
}
export function AppStatus() {
  const { s, set, toast, w, put, consent, data: d } = useWapp()
  const [fc, setFc] = useState(0), [auth, setAuth] = useState(false), [copy, setCopy] = useState(false), [sig, setSig] = useState(''), [doc, setDoc] = useState(null), [read, setRead] = useState(false), [mail, setMail] = useState(''), [all, setAll] = useState(false)
  /* W-6.1: sample applications loaded without a number get one */
  useEffect(() => { if (w.status && w.status !== 'draft' && !w.appNo) { const appNo = w.appId === 'a-demo' ? 'WC-A-10482' : newAppNo(); put({ appNo }); set((p) => ({ apps: (p.apps || []).map((a) => a.id === w.appId ? { ...a, appNo } : a) })) } }, [w.status, w.appNo])
  if (w.status && !w.session) return <Page narrow title="Your application"><Empty icon={Lock} title="Sign in to see your application" sub="Use the mobile number you applied with."><Btn onClick={() => { set({ signinRole: 'washer' }); go('signin') }}>Sign in</Btn></Empty></Page>
  if (!w.status || w.status === 'draft') return <Page narrow title="Your application"><Empty icon={FileText} title={w.status === 'draft' ? 'Your application isn’t sent yet' : 'No application yet'} sub={w.status === 'draft' ? 'Everything you entered is saved.' : 'It takes about 10 minutes.'}><Btn to="w-apply">{w.status === 'draft' ? 'Continue your application' : 'Apply to wash'}</Btn></Empty></Page>
  const sync = (status, extra = {}) => { put({ status, ...extra }); set((p) => ({ apps: (p.apps || []).map((a) => a.id === w.appId ? { ...a, status: { review: 'New', conditional: 'Conditionally approved', check: 'Check ordered', approved: 'Approved', preadverse: 'Pre-adverse notice sent', rejected: 'Not approved' }[status] || a.status, reason: extra.reason || a.reason } : a) })) }
  const pick = (k) => { if (k === 'sent' || k === 'review') sync('review'); else if (k === 'conditional') sync('conditional', { level: w.suggested || 1 }); else if (k === 'check') sync('check', { level: w.level || w.suggested || 1 }); else sync('approved', { level: w.level || w.suggested || 1 }) }
  const lv = noCar(d) ? 1 : w.level || w.suggested || 1, name = first(d.name), mailOk = /^\S+@\S+\.\S+$/.test((d.email || mail).trim()), sentTo = d.email ? <b>{d.email}</b> : 'the email on your application', reapply = addDays(90, w.rejectedAt || Date.now())
  const head = { review: ['We’re reviewing your application', 'Most reviews take one working day. We text you at ' + w.phone + '.'], conditional: [`You’re conditionally approved, ${name}`, 'One step left: the background check.'], check: ['Your background check is running', 'Usually 1 to 3 working days. We text you when it’s done.'], approved: [`You’re approved, ${name}!`, w.session ? 'Set up payouts and start getting offers.' : 'Sign in, set up payouts and start getting offers.'], preadverse: ['Before we make a decision', 'Something in your background report may affect your application.'], rejected: ['We can’t approve your application', w.reasonType === 'bg' ? 'This decision was based in whole or in part on your background report.' : 'Here’s why, and what you can do.'] }[w.status]
  /* STATUS: the demo's simple page. One line of step info; the five-step tracker opens from "See all steps" */
  const at = w.status === 'approved' ? 4 : w.status === 'review' ? 1 : w.status === 'conditional' ? 2 : 3
  const stepLine = <span id="st-step" className="row between wrap" style={{ '--g': '8px' }}><span className="muted xs">Step {at + 1} of 5 · {STAGES[at][1]}</span><button type="button" id="st-all" className="st-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Hide steps' : 'See all steps'}<ChevronDown size={14} className={all ? 'up' : ''} /></button></span>
  const tracker = all && <div id="st-steps" className="stack" style={{ '--g': '10px' }}><StatusDots status={w.status} onPick={pick} /><span className="tk-hint">Prototype: tap a step to see that screen</span></div>
  const rev = w.status === 'review'
  return <Page narrow title={rev ? <><span className="muted">Thanks!</span> You’re on the list, {name}.</> : head[0]} sub={rev ? null : head[1]}>
    {rev ? <div id="st-card" className="card tint-sky stack" style={{ '--g': '6px' }}><b>We’re reviewing your application</b><span className="small">We’ll text you at {w.phone} once you’re approved. Most reviews take one working day.</span>{stepLine}{tracker}</div>
      : <div id="st-card" className="card flat stack" style={{ '--g': '10px' }}>{stepLine}{tracker}</div>}
    {/* example offer, no pay figure: this page is seen before approval */}
    {rev && <div id="st-offer" className="card stack" style={{ '--g': '6px' }} aria-label="Example offer"><span className="eyebrow">Then offers arrive like this</span><b className="h3">Quick Exterior Wash</b><span className="muted small">SUV in San Mateo · Tomorrow, 10 to 12</span><div className="row" style={{ '--g': '8px', marginTop: 4 }} aria-hidden="true"><span className="btn sm grow st-fake">Accept</span><span className="btn sm line st-fake">Pass</span></div></div>}
    {/* W-6.1 */}
    <div className="card flat stack" style={{ '--g': '4px' }}><div id="st-appno" className="row between"><span className="muted small">Application number</span><b className="num">{w.appNo || '…'}</b></div>
      {rev && <span id="st-received" className="muted xs">We received your application. Keep your application number, {w.appNo}, in case you contact us.</span>}</div>
    {/* W-6.17: approved, payout account not connected */}
    {w.status === 'approved' && !w.payout && <div id="st-payout" className="banner warn"><Landmark size={18} /><span className="grow"><b>Connect your payout account to receive earnings.</b> You don’t get offers until it is connected.{w.session && <span className="row" style={{ marginTop: 8 }}><Btn kind="sm" to="w-setup">Connect payout account</Btn></span>}</span></div>}
    {/* W-6.5 */}
    {noCar(d) && w.status !== 'rejected' && <div id="st-nocar" className="banner"><Info size={18} /><span>You travel by bike or public transit, so you can be approved for <b>kit Level 1 only</b>. Tell our team if you get a vehicle later.</span></div>}
    {rev && <>
      {all && <><div className="card stack" style={{ '--g': '6px' }}><span className="eyebrow">What we check</span><ul className="agree"><li>Your ID and selfie</li><li>Your kit photos, to set your level</li><li>Your areas: we need jobs near you</li></ul></div>
        <LevelCard lvl={lv} final={!!w.level} capped={noCar(d) && levelOf(d.kit) > 1} /></>}
      <span id="st-later" className="muted xs">Conditional approval, the background check and its notices open from here when that step comes.</span>
      <button className="btn sm line" style={{ alignSelf: 'start' }} onClick={() => pick('conditional')}>Sample: the team approves you conditionally</button></>}
    {w.status === 'conditional' && <>
      <div className="card tint-mint stack" style={{ '--g': '4px' }}><span className="eyebrow">Your level</span><b>Level {lv} · {KITS[lv - 1][1]}</b><span className="small">Confirmed by our team.</span></div>
      <div className="card stack" style={{ '--g': '10px' }}><span className="row" style={{ '--g': '10px' }}><ShieldCheck size={20} /><b>Next: background check</b></span><span className="small muted">It runs only now, after your conditional approval. {BRAND.name} pays for it. It runs on the provider’s secure page; you add your date of birth and past addresses there; your Social Security number is already with them. We remind you after 3 and 7 days; the invite closes after 30 days.</span>
        <NetGuard id="net-line"><Btn icon={ArrowRight} onClick={() => setFc(1)}>Start the background check</Btn></NetGuard></div></>}
    {w.status === 'check' && <div className="card stack" style={{ '--g': '8px' }}><span className="row" style={{ '--g': '10px' }}><Hourglass size={20} /><b>Waiting for the provider</b></span><span className="small muted">You finished your part on {fmtDate(new Date(w.checkAt || Date.now()))}. Nothing to do now.</span>
      <button className="btn sm line" style={{ alignSelf: 'start' }} onClick={() => pick('approved')}>Sample: the check comes back clear</button></div>}
    {w.status === 'approved' && <>
      <div className="card tint-mint stack" style={{ '--g': '4px' }}><span className="eyebrow">Your level</span><b>Level {lv} · {KITS[lv - 1][1]}</b></div>
      <div className="card stack" style={{ '--g': '8px' }}><b>{w.session ? 'One more thing, about 5 minutes' : 'Two more things, about 5 minutes'}</b><ol className="agree">{!w.session && <li>Sign in with {w.phone}</li>}<li>Check your profile and connect your bank account with Stripe for payouts</li></ol>
        {w.session ? <Btn icon={ArrowRight} to="w-setup">Set up your account</Btn> : <Btn icon={ArrowRight} onClick={() => { set({ signinRole: 'washer' }); go('signin') }}>Sign in</Btn>}</div></>}
    {w.status === 'preadverse' && <div className="card stack" style={{ '--g': '10px' }}>
      <span className="eyebrow">Pre-adverse action notice · {fmtDate(new Date(w.preAt || Date.now()))}</span>
      <p className="small">We received a background report about you that may lead us not to approve your application. No decision has been made yet. Please look at the report. If anything in it is wrong or incomplete, contact the background check provider to dispute it.</p>
      <div className="list"><Row icon={FileText} title="Your background report" sub="A copy of the report we received" onClick={() => setDoc('report')} chev /><Row icon={FileText} title="A Summary of Your Rights Under the Fair Credit Reporting Act" onClick={() => setDoc('rights')} chev /><Row icon={ShieldCheck} title="Dispute with the provider" sub="Sample: opens the provider’s dispute page" onClick={() => toast('Sample: opens the provider’s dispute page')} chev /></div>
      <div className="banner"><Clock size={18} /><span>We won’t decide before <b>{fmtDate(addDays(7, w.preAt || Date.now()))}</b>. If you dispute, we wait for the result.</span></div>
      <span id="st-pre-mail" className="small">We sent this notice and a copy of your report by email to {sentTo}.</span>
      <span className="muted xs">Prototype: 7 days here. The exact waiting time is with our lawyer.</span></div>}
    {w.status === 'rejected' && <>
      {w.reasonType === 'bg' ? <div className="card stack" style={{ '--g': '10px' }}><span className="eyebrow">Adverse action notice · {fmtDate(new Date(w.rejectedAt || Date.now()))}</span>
        <p className="small">We can’t approve your application based in whole or in part on information in your background report.</p>
        <KV rows={[['Report from', 'Background check provider (sample)'], ['Address', 'Provider’s address shows here'], ['Phone', 'Provider’s toll-free number shows here']]} />
        <ul className="agree small"><li>The provider did not make this decision and can’t explain why it was made.</li><li>You have the right to a free copy of your report from the provider if you ask within 60 days.</li><li>You have the right to dispute anything in the report that is wrong or incomplete.</li></ul>
        <span id="st-adv-mail" className="small">We sent this notice by email to {sentTo}.</span></div>
        : <div className="card stack" style={{ '--g': '8px' }}><span className="eyebrow">Reason</span><b>{w.reason || REASONS[0]}</b><span className="small muted">{(w.reason || REASONS[0]) === REASONS[0] ? 'Your ID photo or selfie couldn’t be matched. A new application with a clear photo of a valid ID usually solves it.' : 'Our team wrote this reason to your record. Reply to our text if you think it’s wrong.'}</span></div>}
      <div className="card stack" style={{ '--g': '8px' }}><b>Apply again</b><span className="small muted">You can send a new application from <b>{fmtDate(reapply)}</b>. Our team sees this application and the reason when you do.</span>
        <div className="row wrap"><Btn kind="sm" disabled>Apply again</Btn><Btn kind="sm ghost" onClick={() => { put((cur) => ({ history: [...(cur.history || []), { at: cur.rejectedAt || Date.now(), reason: cur.reasonType === 'bg' ? 'Background report' : cur.reason || REASONS[0] }], status: 'draft', step: 2, reapply: true, reason: null, reasonType: null, level: null, data: { ...cur.data, id: null, selfie: null, selfieImg: null, kitPics: {} } })); go('w-apply') }}>Sample: the date has passed</Btn></div></div></>}
    <div className="protobox"><span className="eyebrow">Prototype · other outcomes</span><div className="row wrap" style={{ '--g': '6px' }}>
      <button className="btn sm line" onClick={() => sync('preadverse', { preAt: Date.now() })}>Pre-adverse notice</button>
      <button className="btn sm line" onClick={() => sync('rejected', { reasonType: 'bg', rejectedAt: Date.now(), reason: 'Background report' })}>Not approved: background</button>
      <button className="btn sm line" onClick={() => sync('rejected', { reasonType: 'app', rejectedAt: Date.now(), reason: REASONS[0] })}>Not approved: application</button></div></div>
    <Sheet open={fc > 0} onClose={() => setFc(0)} title={fc === 1 ? 'Background check disclosure' : fc === 2 ? 'Your authorization' : 'Provider’s secure page'}>
      {/* W-6.7: the disclosure box holds the disclosure and nothing else; everything else sits outside and below it */}
      {fc === 1 && <><div id="fc-disclosure" className="ob-disclosure"><p>{BRAND.name} may obtain a consumer report (a background check) about you from a consumer reporting agency, to decide whether you can work with {BRAND.name} as an independent contractor, and again once a year while you do.</p></div>
        <label className="check"><input id="fc-read" type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} />I have read the disclosure above</label>
        <span id="fc-next" className="small muted">What happens next: you give your authorization on the next screen, then the provider’s secure page opens. Results usually take 1 to 3 working days and we text you when they are back.</span>
        <Btn kind="block" disabled={!read} onClick={() => setFc(2)}>Continue</Btn></>}
      {fc === 2 && <><label className="check"><input id="fc-auth" type="checkbox" checked={auth} onChange={(e) => setAuth(e.target.checked)} />I authorize {BRAND.name} to get background reports about me now and once a year while I work with {BRAND.name}.</label>
        <span id="fc-noauth" className="small muted">The background check can’t run without your authorization, and we can’t approve an application without the check.</span>
        <div className="card flat small">California applicants: you can see the provider’s name, address and phone, and how to inspect your file, in the California notice.</div>
        {/* W-6.10 */}
        <label className="check"><input id="fc-copy" type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} />Send me a free copy of my report.</label>
        {/* E-6.14: notices about the check go by email, so an email is required before screening */}
        {!d.email && <Field label="Email" hint="We email you about your background check, including if it doesn’t go through."><Input id="fc-email" type="email" inputMode="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} /></Field>}
        <Field label="Type your full name to sign"><Input id="fc-sign" value={sig} onChange={(e) => setSig(e.target.value)} /></Field>
        <Btn kind="block" disabled={!read || !auth || !mailOk || sig.trim().length < 3} onClick={() => { consent(['fcra_disclosure', 'fcra_auth', 'ca_notice'].concat(copy ? ['report_copy'] : []), { signature: sig.trim() })
          put((cur) => ({ copy, data: { ...(cur.data || {}), copy, email: (cur.data || {}).email || mail.trim() } })); set((p) => ({ apps: (p.apps || []).map((a) => a.id === w.appId ? { ...a, copy, email: a.email && a.email !== '–' ? a.email : mail.trim() || a.email } : a) })); setFc(3) }}>Continue to the provider’s secure page</Btn></>}
      {fc === 3 && <><div className="card flat stack" style={{ '--g': '6px' }}><span className="row" style={{ '--g': '8px' }}><Lock size={18} /><b>Sample: the provider’s page opens here</b></span><span className="small muted">You add your date of birth and past addresses on their page. Your Social Security number came from your application. {BRAND.name} keeps only its last 4 digits.</span></div>
        <Btn kind="block" onClick={() => { sync('check', { checkAt: Date.now(), level: lv }); setFc(0); toast('Done. We text you when the check is back.') }}>Sample: finish on the provider’s page</Btn></>}
    </Sheet>
    <Sheet open={!!doc} onClose={() => setDoc(null)} title={doc === 'report' ? 'Your background report (sample)' : 'Summary of your rights'}><p className="small muted">{doc === 'report' ? 'Sample: the copy of the report from the provider shows here.' : 'Sample: the official FCRA summary of rights shows here.'}</p><Btn kind="ghost" onClick={() => setDoc(null)}>Close</Btn></Sheet>
  </Page>
}

/* ---------- first sign-in setup ---------- */
export function WSetup() {
  const { s, set, toast, w, put, consent, data: d } = useWapp()
  const [i, setI] = useState(0), [loc, setLoc] = useState(false), [push, setPush] = useState(false), [stripe, setStripe] = useState(false), [paid, setPaid] = useState(!!w.payout), [areas, setAreas] = useState(d.areas || [])
  if (!w.session) return <Page narrow title="Set up your account"><Empty icon={Lock} title="Sign in first" sub="Use the mobile number you applied with."><Btn onClick={() => { set({ signinRole: 'washer' }); go('signin') }}>Sign in</Btn></Empty></Page>
  if (w.status !== 'approved') return <Page narrow title="Set up your account"><Empty icon={Lock} title="Not approved yet" sub="Set up opens after your application is approved."><Btn to="w-status">See your application</Btn></Empty></Page>
  const steps = [
    { t: 'Your profile', s: 'This is what customers see.', ok: areas.length > 0, body: <>
      <div className="card row"><Avatar src={d.selfieImg} /><span className="grow"><b className="h3" style={{ display: 'block' }}>{shortN(d.name) || 'Maria G.'}</b><span className="muted small">Level {w.level || 1} · New washer</span></span><Badge tone="ok"><Check size={12} />ID checked</Badge></div>
      <span className="muted small">Your photo comes from your selfie. To change it, take a new selfie: we check it again.</span>
      <Section title="Where you take jobs"><AreaPick value={areas} onChange={setAreas} note={false} /></Section></> },
    { t: 'Permissions', s: 'Two things the app needs to send you jobs.', ok: loc, body: <div className="list">
      <Row icon={MapPin} title="Location while you work" sub="So we send jobs near you and tell the customer you’ve arrived. Only on during a job." right={loc ? <Badge tone="ok">On</Badge> : <button type="button" className="btn sm" onClick={() => { setLoc(true); consent(['location']) }}>Allow</button>} />
      <Row icon={Bell} title="Notifications" sub="New offers arrive here and by text." right={push ? <Badge tone="ok">On</Badge> : <button type="button" className="btn sm line" onClick={async () => { await askPush(); setPush(true); consent(['push']) }}>Allow</button>} /></div> },
    { t: 'Get paid with Stripe', s: `${BRAND.name} pays you every Friday through Stripe.`, ok: paid, body: <>
      <div className="card stack" style={{ '--g': '8px' }}><span className="row" style={{ '--g': '10px' }}><Landmark size={20} /><b>On Stripe’s secure page you add</b></span><ul className="agree small"><li>Your bank account for payouts</li><li>Your Social Security number is filled in from your application, for your 1099 tax form</li><li>A quick ID check</li></ul><span className="muted xs">{BRAND.name} never sees your full bank number and keeps only the last 4 digits of your SSN. Stripe keeps them.</span></div>
      {paid ? <div className="banner ok"><Check size={18} />Payouts go to Bank ••••6789.</div> : <Btn icon={ArrowRight} onClick={() => setStripe(true)}>Set up payouts</Btn>}
      <Sheet open={stripe} onClose={() => setStripe(false)} title="Stripe’s page (sample)"><span className="small muted">Sample: Stripe’s secure setup opens here. You accept Stripe’s Connected Account Agreement there.</span>
        <Btn kind="block" onClick={() => { setPaid(true); setStripe(false); put({ payout: 'Bank ••••6789' }); consent(['stripe']) }}>Sample: finish Stripe setup</Btn></Sheet></> },
    { t: 'You’re ready', s: 'Go online when you want offers. Turn it off any time.', ok: true, cta: 'Go online and see offers', body: <div className="list"><Row icon={User} title="Profile" sub={`${shortN(d.name) || 'Maria G.'} · ${areas.join(', ')}`} /><Row icon={Bell} title="Notifications" sub={push ? 'On' : 'Off: offers still come by text'} /><Row icon={Wallet} title="Payouts" sub="Bank ••••6789 · every Friday" /></div> },
  ]
  const st = steps[i]
  const next = () => { if (i < steps.length - 1) return setI(i + 1); put({ setupDone: true, data: { ...d, areas } }); set((p) => ({ washer: { ...p.washer, online: true } })); toast('You’re online'); go('w-offers') }
  return <div className="page narrow stack" style={{ '--g': '20px' }}>
    <div className="row"><button className="btn icon" aria-label="Back" style={{ marginLeft: -10 }} onClick={() => i ? setI(i - 1) : go('w-status')}>←</button><div className="steps grow">{steps.map((_, k) => <i key={k} className={k < i ? 'on' : k === i ? 'now' : ''} />)}</div><span className="muted xs num">{i + 1}/{steps.length}</span></div>
    <div><h1 className="h1">{st.t}</h1>{st.s && <p className="muted" style={{ marginTop: 6 }}>{st.s}</p>}</div>
    {/* W-6.17: stays on every setup step until the payout account is connected */}
    {!paid && <div id="su-payout" className="banner warn"><Landmark size={18} /><span className="grow"><b>Connect your payout account to receive earnings.</b>{i !== 2 && <span className="row" style={{ marginTop: 8 }}><button type="button" className="btn sm" onClick={() => setI(2)}>Connect payout account</button></span>}</span></div>}
    {st.body}
    <NetGuard id="net-line"><Btn kind="block" disabled={!st.ok} onClick={next}>{st.cta || 'Continue'}</Btn></NetGuard>
  </div>
}

/* ---------- license expiry (K40) ---------- */
export function LicenseNotice() {
  const { s, set, toast } = useStore(), w = s.washer, [open, setOpen] = useState(false), [v, setV] = useState({ noFail: true })
  if (!w.licExp) return null
  const left = Math.ceil((new Date(w.licExp) - new Date('2026-12-15')) / 86400000), expired = w.licExpired || left <= 0
  if (left > 30 && !expired) return null
  return <>
    <div className={'banner ' + (expired ? 'bad' : 'warn')}><IdCard size={18} /><span className="grow"><b>{expired ? 'Your driver’s license has expired.' : `Your driver’s license expires on ${fmtDate(new Date(w.licExp))}.`}</b> {expired ? 'Offers are paused until you add the new one.' : 'Add the new one before then to keep getting offers.'}
      <span className="row wrap" style={{ marginTop: 8, '--g': '8px' }}><button className="btn sm" onClick={() => setOpen(true)}>Add the new license</button>{!expired && <button className="btn sm ghost" onClick={() => set((p) => ({ washer: { ...p.washer, licExpired: true } }))}>Sample: it has expired</button>}</span></span></div>
    <Sheet open={open} onClose={() => setOpen(false)} title="Your new driver’s license"><IdCapture value={v} onChange={(x) => { setV(x); if (x.confirmed) { set((p) => ({ washer: { ...p.washer, licExp: '2031-01-10', licExpired: false } })); setOpen(false); toast('License updated. Offers are on.') } }} name={w.name} compact /></Sheet>
  </>
}
