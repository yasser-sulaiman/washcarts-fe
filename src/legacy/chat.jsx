import { ArrowLeft, ArrowUp, Mic, Square, Volume2, VolumeX, ClipboardList, Lock, Camera, Check, Pencil, Undo2, RotateCcw, Wallet, MessageSquareText, BellRing, MapPin, CreditCard, WifiOff } from 'lucide-react'
import { LegalBody, MarketingCard, askPush, CardSheet } from './customer'
import { useState, useEffect, useRef } from 'react'
import { Btn, Logo, Sheet, BrandSteps, Phase2, P2Tag } from '@/components/ui'
import { go } from '@/lib/router'
import { useStore } from '@/store/use-store'
import { useViewport } from '@/lib/hooks/use-viewport'
import { priceTag } from '@/lib/money'
import { BRAND } from '@/config/brand'
import { zipArea } from '@/config/pilot'
import { SERVICES, PAYOUT, EXTRAS as LEX } from '@/config/services'
import { pilotOnly, isOffline, NET_MSG } from '@/config/phases'
import { kbFind } from '@/features/matching/utils/matching'

const NAME = 'WashCarts'
const SIZES = ['Sedan', 'SUV', 'Large SUV or truck']
const COND = ['Light dust, just needs a refresh', 'Everyday dirt inside and out', 'Needs a deep clean']
const ADDONS = ['Add a quick interior', 'Add interior windows', 'No thanks, exterior only']
const PLACES = ['Home driveway or garage', 'Apartment or condo parking', 'Workplace parking', 'Shopping center or other private lot', 'Street parking']
const WINDOWS = ['8–10 AM', '10 AM–12 PM', '12–2 PM', '2–4 PM', '4–6 PM', 'Flexible']
/* a window counts for today only if it starts 3 hours from now or later (the washer needs the lead time) */
const START = { '8–10 AM': 8, '10 AM–12 PM': 10, '12–2 PM': 12, '2–4 PM': 14, '4–6 PM': 16 }
const openToday = (w) => w === 'Flexible' ? Object.values(START).some((h) => h >= new Date().getHours() + 3) : START[w] >= new Date().getHours() + 3
/* E-30.3 (Phase 2): the team's service hours and switched-off windows (setup.hours, setup.windowsOff) limit the time step */
const winOn = (s, w) => { if (pilotOnly(s) || w === 'Flexible') return true; const h = (s.setup && s.setup.hours) || { from: 8, to: 18 }, off = (s.setup && s.setup.windowsOff) || []; return START[w] >= h.from && START[w] + 2 <= h.to && !off.includes(START[w]) }
/* E-19.4 (Phase 2): "Usually $85–125" reads the team's price research once they have added to it (setup.research) */
const RSVC = { exterior: 'Exterior wash', mobile: 'Mobile detailing', shop: 'Detail shop' }
const usually = (s, k, v) => { const p = pilotOnly(s) ? [] : ((s.setup && s.setup.research) || []).filter((x) => x.service === RSVC[k]).map((x) => x.price); return !p.length ? v.market : Math.min(...p) === Math.max(...p) ? '$' + p[0] : `$${Math.min(...p)}–${Math.max(...p)}` }
/* M-4.6: the day picker offers exactly the next n days (setup.bookDays, 7 by default); today counts only while a window is still open */
const DAYFMT = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const mkDays = (n) => { const o = []; for (let i = Object.keys(START).some((w) => openToday(w)) ? 0 : 1; o.length < n; i++) { const t = new Date(); t.setDate(t.getDate() + i); o.push(i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYFMT.format(t)) } return o }
const DAYS = mkDays(7)
/* M-4.6: a date past the booking window, typed or spoken. Returns how to name it, or null */
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const laterDate = (t, n) => { const x = t.toLowerCase()
  if (/\b(a )?later date\b|\bnext month\b|\bin (a|one|two|three|four|\d+) (weeks?|months?)\b|\b(two|three|four|\d+) weeks\b|week after next|further out/.test(x)) return 'a later date'
  const dn = x.match(/\bin (\d+) days\b/); if (dn) return +dn[1] > n ? 'a later date' : null
  const m = x.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})\b/), sl = x.match(/\b(\d{1,2})\/(\d{1,2})\b/), md = m ? [MON.indexOf(m[1]), +m[2]] : sl ? [+sl[1] - 1, +sl[2]] : null
  if (!md) return null
  const now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), day = new Date(now.getFullYear(), md[0], md[1]); if (day < day0) day.setFullYear(day.getFullYear() + 1)
  return (day - day0) / 864e5 > n ? DAYFMT.format(day) : null }
const ACCESS = ['Yes, I can unlock it remotely', 'I’ll open the car (PIN required)']
/* algorithm 10.5 / 3.7: special surfaces. Which models are convertibles, which only come as one, which brands always get the coating question */
const CONV_ONLY = /\b(boxster|mx-?5|miata|z4|4c spider|spider|slk|sl ?\d{2,3}|spyder|roadster|s2000)\b/i
const CONV_BOTH = /\b(911|mustang|mini|wrangler|camaro|beetle|4 series|e-?class|c-?class|a5|cabrio|convertible)\b/i
const LUX = /\b(porsche|ferrari|lamborghini|mclaren|bentley|rolls|aston|maserati|range rover|lucid|amg|bmw m\d|audi r8|tesla plaid)\b/i
const TOPS = ['Yes, fabric top', 'Yes, hard top', 'No']
const FINISH = ['Matte paint', 'Wrap or PPF', 'Ceramic coating', 'No special finish', 'Not sure, I’ll send a photo']
const special = (d) => d.top === TOPS[0] || d.top === 'Fabric top' || (d.finish && d.finish !== FINISH[3])
/* algorithm 10.1–10.3: the price moves with the time slot and is locked when the customer books. Sample deltas: the only movement is the time-slot saving, the net price holds */
const SLOT = { '8–10 AM': 0, '10 AM–12 PM': 0, '12–2 PM': -4, '2–4 PM': -8, '4–6 PM': 0, Flexible: -10 }
/* M-4.5: sample availability. One 2-hour window a day has no washer free and shows as "Limited": the last window of Tomorrow, one window earlier each following day. Deterministic; the real answer comes from washer calendars */
const W2 = Object.keys(START)
const dayOff = (day) => day === 'Today' ? 0 : DAYS.indexOf(day) + (DAYS[0] === 'Today' ? 0 : 1)
const limited = (day, w) => !!day && DAYS.includes(day) && W2[(5 - dayOff(day) % 5) % 5] === w
const openAt = (day, w) => (day !== 'Today' || openToday(w)) && !limited(day, w)
const slotName = (o) => o.day + ', ' + o.window
/* M-4.3: the first window that is still open and has a washer */
const earliest = (ok = () => true) => { for (const day of DAYS) { const w = W2.find((x) => ok(x) && openAt(day, x)); if (w) return { day, window: w } } return null }
/* M-4.5: the two available windows closest in time to the one asked for */
const nearest = (day, w) => { const at = (o) => dayOff(o.day) * 24 + START[o.window], t0 = at({ day, window: w }); return DAYS.flatMap((dd) => W2.filter((x) => openAt(dd, x)).map((x) => ({ day: dd, window: x }))).sort((a, b) => Math.abs(at(a) - t0) - Math.abs(at(b) - t0)).slice(0, 2) }
const EARLY = /\b(earliest|soonest|as soon as (possible|you can)|asap|first available|next available)\b/i
/* M-3.12: a wash for a car that is not the customer's own */
const GIFT = /\bgift(?! ?cards?)\b|\b(someone|somebody) else'?’?s car\b|\bnot my (own )?car\b|\b(for|wash|surprise) my (mom|mother|dad|father|wife|husband|friend|son|daughter|boss|neighbou?r|girlfriend|boyfriend|partner|brother|sister|parents?)\b/i
/* S-21.8: wants to wash cars with us */
const JOIN = /\b(become|becoming|work(ing)? as|apply(ing)? (to be|as)|sign(ing)? up as|join(ing)? as|jobs? as) (a |an |your )?(washer|detailer)s?\b|\b(i|we|me)\b.*\bbe (a |an )?(washer|detailer)\b|^be a washer\b|\bwork(ing)? (with|for) (washcarts|wash carts|you)\b|\bwasher jobs?\b|\byou (guys )?hiring\b|\bapply to wash\b|\bwash cars (for|with) (you|washcarts)\b/i
/* S-21.6: 13 to 19 digits, spaces or dashes allowed */
const CARDNO = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/
const EXTRAS = [['interior', 'Quick interior', 'Vacuum, wipe-down and inside windows', 20], ['windows', 'Interior windows', 'Inside glass only', 10]]
const VALUABLES = 'I understand, I’ll remove valuables'
/* M-32.3: what to do if the car is dirtier than described (exterior wash). Saved on the request as auto20 | ask | none */
const PREFS = ['Approve up to $20 automatically', 'Ask me first', 'Don’t add anything'], PREF_CODE = { [PREFS[0]]: 'auto20', [PREFS[1]]: 'ask', [PREFS[2]]: 'none' }
/* M-18.4 (proposal of 18 Dec): heavy pet hair, odor or mold is a special job. No fixed amount: the team sets it and asks the customer first */
const HEAVY_OK = 'OK, ask me first', HEAVY_NO = 'Leave it out'
const heavyAsk = (d) => d.heavy === 'ask' && !!d.heavyKind && inside(d)
const heavyOf = (t) => /\b(pet|dog|cat) hair\b|\bshedding\b/i.test(t) ? 'heavy pet hair' : /\b(odou?rs?|smell\w*|smok\w+|stink\w*)\b/i.test(t) ? 'a strong odor' : /\b(mold|mould|mildew)\b/i.test(t) ? 'mold' : null
/* S-16.5: the customer reports damage in the chat (not a "will it scratch?" question) */
const damaged = (t) => /\b(scratched|dented|damaged|cracked|chipped|broke|broken|(a|new|big|deep) (scratch|dent)|(scratch|scratches|dent|dents) on)\b/i.test(t) && !/^(will|can|could|does|do|is it|would|what if)\b/i.test(t.trim())
const PLATE_OK = (t) => /^[A-Za-z0-9][A-Za-z0-9 -]{0,8}[A-Za-z0-9]$/.test(String(t || '').trim()) && String(t).replace(/[^A-Za-z0-9]/g, '').length <= 8
const LABEL = { top: 'Top', finish: 'Finish', extras: 'Add-ons', tip: 'Tip', access: 'Unlock', valuables: 'Valuables', company: 'Receipt for', phone: 'Mobile number', zip: 'Area', size: 'Vehicle type', car: 'Car', plate: 'License plate', condition: 'Condition', service: 'Service', addon: 'Add-on', water: 'Water and power', extraPref: 'If dirtier', heavy: 'Special job', parked: 'Parked', permission: 'Permission', day: 'Day', window: 'Time', name: 'Name', address: 'Address', email: 'Email', note: 'Access note' }
const BOOKNOW = /^Book now · \$/
const SUB = { [COND[0]]: 'Basically clean. It just wants to sparkle.', [COND[1]]: 'Crumbs, coffee, life.', [COND[2]]: 'Mud, pet hair, mystery stains. We don’t judge.', [ADDONS[0]]: 'Vacuum, wipe-down and inside windows · +$20', [ADDONS[1]]: '+$10', Flexible: 'Any time that day', [PREFS[0]]: 'You get a text with the amount', [PREFS[1]]: 'Default · we text you before anything is added', [PREFS[2]]: 'The wash is done as booked' }
/* E-30.1: the interior add-on follows the price set in Setup (lib applyPrices); the exterior prices come from SERVICES */
const lex = (k) => LEX.find((e) => e.k === k) || {}
const syncPrices = () => { EXTRAS[0][3] = lex('interior').amount; SUB[ADDONS[0]] = 'Vacuum, wipe-down and inside windows · +$' + lex('interior').amount }
const DEPS = { service: ['addon', 'extras', 'extraPref', 'water', 'access', 'valuables'], addon: ['access', 'valuables'], extras: ['access', 'valuables'], parked: ['permission'], zip: ['area', 'out', 'outAck'], car: ['top', 'finish'], phone: ['verified'] }
const inside = (d) => (d.service === 'exterior' && (d.extras || []).length > 0) || d.service === 'mobile'
const pick = (list, t) => list.find((x) => x.toLowerCase() === t.trim().toLowerCase())
const recFor = (d) => d.condition === COND[0] ? 'exterior' : d.condition === COND[1] ? 'mobile' : 'mobile'
/* the two services that fit the car's condition: light → exterior + detailing; everyday → detailing + exterior; deep → detailing + shop */
const fitsFor = (d) => d.condition === COND[2] ? ['mobile', 'shop'] : d.condition === COND[1] ? ['mobile', 'exterior'] : ['exterior', 'mobile']
/* card now, charged after the wash: exterior and detailing inside the pilot ZIPs. A partner shop and anything outside the pilot is confirmed by the team first */
const byCard = (d) => (d.service === 'exterior' || d.service === 'mobile') && !d.out
const extrasSum = (d) => EXTRAS.filter(([k]) => (d.extras || []).includes(k)).reduce((n, x) => n + x[3], 0)
/* M-18.1: $10 off when the detailer may use the customer's water and power. M-18.4: a special job never changes the price at booking */
const waterOff = (d) => d.service === 'mobile' && /customer/i.test(d.water || '') ? 10 : 0
const care = (svc, d) => special(d) ? (svc === 'exterior' ? 14 : svc === 'mobile' ? 20 : 0) : 0
const slot = (d, w) => SLOT[w || d.window] || 0
const baseOf = (svc, d, w) => { const s = SERVICES[svc]; if (svc === 'shop') return !d.size || d.size === 'Sedan' ? s.price.Sedan : null; return d.size ? s.price[d.size] + care(svc, d) + slot(d, w) : null }
const net = (d, w) => { if (!d.service) return null; const b = baseOf(d.service, d, w); if (b === null) return null
  if (d.service === 'exterior') return b + extrasSum(d)
  if (d.service === 'mobile') return b - waterOff(d)
  return b }
const priceFor = (d) => { if (!d.service) return null; const n = net(d)
  if (n === null) return d.service === 'shop' && d.size ? 'Quote' : 'from ' + priceTag(d.service, 'Sedan')
  return (d.out ? 'about $' : '$') + n }
/* when the wash starts (saved on the request) */
/* S-4.8: a request sent between 9 PM and 8 AM is matched by 8 AM */
const nightNow = () => { const h = new Date().getHours(); return h >= 21 || h < 8 }
const startOf = (d) => { if (!d.day) return undefined; const off = d.day === 'Today' ? 0 : d.day === 'Tomorrow' ? 1 : DAYS.indexOf(d.day) - DAYS.indexOf('Tomorrow') + 1, t = new Date(); t.setDate(t.getDate() + Math.max(0, off)); t.setHours(START[d.window] || Math.min(...Object.values(START).filter((h) => off > 0 || h >= new Date().getHours() + 3).concat([16])), 0, 0, 0); return t.getTime() }
const whenOf = (d) => d.day ? d.day + (d.window ? ', ' + (d.window === 'Flexible' ? 'any time' : d.window) : '') : ''
const exNames = (d) => (d.extras || []).length ? EXTRAS.filter(([k]) => d.extras.includes(k)).map((x) => x[1]).join(' + ') : 'None'
const show = (k, d) => k === 'service' ? SERVICES[d.service].name : k === 'extras' ? exNames(d) : d[k]

const IN = ['Palo Alto', 'Redwood City']
const OUTSIDE = ['Menlo Park', 'Mountain View', 'Los Altos', 'San Mateo', 'San Jose', 'Cupertino', 'Sunnyvale', 'Santa Clara', 'San Francisco', 'Oakland', 'Fremont', 'Los Gatos', 'Campbell', 'Milpitas', 'Atherton', 'Woodside', 'Burlingame', 'Foster City', 'Belmont', 'San Carlos']
const place = (t) => { const x = t.toLowerCase(); const z = (t.match(/\b9\d{4}\b/) || [])[0]; if (z) { const a = zipArea(z); return a ? { zip: z, area: a } : { zip: z, out: true, bay: /^9(4\d|5[01])/.test(z) } } const c = IN.find((c) => x.includes(c.toLowerCase())); if (c) return { zip: c, area: c }; const o = OUTSIDE.find((c) => x.includes(c.toLowerCase())); return o ? { zip: o, out: true, bay: true } : null }
/* pull every detail out of a free sentence, typed or spoken, in any order */
function extract(t) {
  const x = t.toLowerCase(), o = {}
  const ph = t.replace(/\D/g, ''); if (ph.length === 10 && /\d{3}\D*\d{3}\D*\d{4}/.test(t)) o.phone = `(${ph.slice(0, 3)}) ${ph.slice(3, 6)}-${ph.slice(6)}`
  if (!o.phone) Object.assign(o, place(t) || {})
  if (/\b(truck|pickup|suburban|tahoe|large suv)\b/.test(x)) o.size = 'Large SUV or truck'; else if (/\b(suv|model y|y model|model x|cr-v|rav4|outback|crossover)\b/.test(x)) o.size = 'SUV'; else if (/\b(sedan|model 3|civic|corolla|camry|accord|mazda 3|coupe|hatchback)\b/.test(x)) o.size = 'Sedan'
  const car = t.match(/\b(white|black|grey|gray|silver|blue|red|green)\s+[A-Za-z][\w-]+(\s+(?!in\b|at\b|on\b|for\b|parked\b|tomorrow\b|today\b)[\w-]+){0,2}/i); if (car) o.car = car[0].replace(/,.*/, '').trim().replace(/^\w/, (c) => c.toUpperCase())
  const pl = t.match(/\b\d[A-Za-z]{3}\d{3}\b/); if (pl) o.plate = pl[0].toUpperCase()
  if (/\b(full detail|partner shop|engine bay|detail shop)\b/.test(x)) o.service = 'shop'; else if (/\b(mobile detail\w*|detailing|inside and out|interior and exterior)\b/.test(x)) o.service = 'mobile'; else if (/\b(exterior|outside only|express wash|quick wash|waterless)\b/.test(x)) o.service = 'exterior'
  if (/\b(light dust|dusty|just dust|refresh)\b/.test(x)) o.condition = COND[0]; else if (/\b(crumbs|coffee|everyday dirt|dirty inside)\b/.test(x)) o.condition = COND[1]; else if (/\b(mud|muddy|pet hair|stain|stains)\b/.test(x)) o.condition = COND[2]
  if (/\b(driveway|garage|at home|my house)\b/.test(x)) o.parked = PLACES[0]; else if (/\b(apartment|condo)\b/.test(x)) o.parked = PLACES[1]; else if (/\b(at work|my work|office|workplace)\b/.test(x)) o.parked = PLACES[2]; else if (/\b(mall|shopping|store)\b/.test(x)) o.parked = PLACES[3]
  if (/\btoday\b/.test(x) && DAYS[0] === 'Today') o.day = 'Today'; else if (/\btomorrow\b/.test(x)) o.day = 'Tomorrow'; else { const dn = DAYS.filter((dd) => !/^To/.test(dd)).find((dd) => x.includes(dd.slice(0, 3).toLowerCase() + 'day') || x.includes(dd.toLowerCase()) || new RegExp('\\b' + ({ Mon: 'monday', Tue: 'tuesday', Wed: 'wednesday', Thu: 'thursday', Fri: 'friday', Sat: 'saturday', Sun: 'sunday' })[dd.slice(0, 3)] + '\\b').test(x)); if (dn) o.day = dn }
  if (/\b(morning|8 ?(am)?|9 ?(am)?)\b/.test(x) && /morning|\b(8|9)\s*am|at (8|9)\b/.test(x)) o.window = WINDOWS[0]; else if (/\b(10|11)\s*(am)?\b/.test(x) && /am|at (10|11)/.test(x)) o.window = WINDOWS[1]; else if (/\b(noon|12|1)\s*pm\b|\bnoon\b/.test(x)) o.window = WINDOWS[2]; else if (/afternoon|\b(2|3)\s*pm\b/.test(x)) o.window = WINDOWS[3]; else if (/evening|\b(4|5)\s*pm\b/.test(x)) o.window = WINDOWS[4]; else if (/flexible|any ?time|whenever/.test(x)) o.window = WINDOWS[5]
  const ad = t.match(/\b\d{1,5}\s+[A-Za-z][\w .]*?\b(st|street|ave|avenue|blvd|boulevard|rd|road|dr|drive|way|ln|lane|ct|court)\b\.?(,\s*[A-Za-z ]+)?/i); if (ad) o.address = ad[0].trim()
  const nm = t.match(/\b(?:my name is|i am|i'm|this is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/); if (nm) o.name = nm[1]
  const em = t.match(/[\w.+-]+@[\w-]+\.[\w.]+/); if (em) o.email = em[0]
  return o
}
const FAQ = [
  [/water|electric|power|hose/, "Not for a Quick Exterior Wash: it's waterless and your washer brings everything. For Mobile Detailing you get $10 off if your detailer can use yours."],
  [/insur|liab|responsib/, 'If you think the wash caused damage, tell us: we look into it, work with the washer and insurers as needed, and responsibility is assessed under the law. Your washer photographs your car before starting, and you can see those photos any time.'],
  [/cancel|resched/, 'Cancelling before the wash starts is free: nothing is charged. If you cancel after it has started, you pay only for the part that was done.'],
  [/price|cost|how much|\$/, () => `A Quick Exterior Wash is $${SERVICES.exterior.price.Sedan} for a sedan, $${SERVICES.exterior.price.SUV} for an SUV and $${SERVICES.exterior.price['Large SUV or truck']} for a large vehicle. ` + 'Mobile Detailing is $199, $229 or $239, and a full detail at a partner shop is $270 for a sedan. That is the price you pay, no ranges.'],
  [/pay|charge|card/, 'Your card is added now and only charged after the wash. For a partner shop we text you the exact price first, and you can say no.'],
  [/late|no.?show|on time/, "If your washer is running more than 15 minutes late, we text you the new arrival time and you get $10 off your next wash. If they can't come, we send someone else."],
  [/paint|scratch|safe|ceramic|wrap/, 'Yes, for everyday dust and dirt. The spray lifts the dirt and clean microfiber towels wipe it off. For heavy mud we recommend Mobile Detailing.'],
  [/be there|home|present|key/, "You don't need to be there for an exterior wash. For the inside, the car has to be unlocked."],
  [/human|person|real|agent/, "I'm an AI assistant built by the " + NAME + ' team. I can pass you to a person: they will text you.'],
]
const faq = (t) => { const x = t.toLowerCase(); const f = FAQ.find(([re]) => re.test(x)); return f && (/\?|^(do|does|is|are|can|what|how|when|who|will)\b/.test(x) ? (typeof f[1] === 'function' ? f[1]() : f[1]) : null) }
/* one parser per field: returns a patch, or a sentence saying what is wrong */
const PERM_LATER = 'Will confirm before the wash'
const F = {
  phone: (t) => extract(t).phone ? { phone: extract(t).phone } : 'That doesn’t look like a 10-digit mobile number. Try again?',
  zip: (t) => place(t) || 'Which city or ZIP code is the car in? For example Palo Alto or 94301.',
  size: (t) => { const v = pick(SIZES, t) || extract(t).size; return v ? { size: v } : 'Pick sedan, SUV, or large SUV or truck.' },
  car: (t) => t.trim().length > 3 ? { car: t.trim() } : 'Tell me the make, model and color.',
  plate: (t) => PLATE_OK(t) ? { plate: t.trim().toUpperCase() } : 'Add the license plate: 2 to 8 letters and numbers.',
  condition: (t) => { const v = pick(COND, t) || extract(t).condition; return v ? { condition: v } : 'Pick the one that fits best.' },
  service: (t) => { const k = Object.keys(SERVICES).find((k) => t.toLowerCase().includes(SERVICES[k].name.toLowerCase()) || t.toLowerCase().includes(SERVICES[k].short.toLowerCase())) || extract(t).service; return k ? { service: k } : 'Choose one of the three services above.' },
  top: (t) => /fabric|soft/i.test(t) ? { top: TOPS[0] } : /hard/i.test(t) ? { top: TOPS[1] } : /^no|not a|isn/i.test(t) ? { top: TOPS[2] } : 'Fabric top, hard top, or not a convertible?',
  finish: (t) => { const v = pick(FINISH, t) || (/matte/i.test(t) ? FINISH[0] : /wrap|ppf|film/i.test(t) ? FINISH[1] : /ceramic|coat/i.test(t) ? FINISH[2] : /not sure|photo|don/i.test(t) ? FINISH[4] : /^no|none|normal/i.test(t) ? FINISH[3] : null); return v ? { finish: v } : 'Pick the closest one, or “Not sure”.' },
  addon: (t) => pick(ADDONS, t) ? { addon: pick(ADDONS, t) } : /window/i.test(t) ? { addon: ADDONS[1] } : /add|interior|inside|yes/i.test(t) && !/only|no\b/i.test(t) ? { addon: ADDONS[0] } : /only|no|exterior/i.test(t) ? { addon: ADDONS[2] } : 'Add the interior, the interior windows, or keep it exterior only?',
  access: (t) => /remote|app|unlock it/i.test(t) && !/myself|pin/i.test(t) ? { access: ACCESS[0] } : /myself|pin|open it|there|present/i.test(t) ? { access: ACCESS[1] } : 'Can you unlock it remotely, or will you open it yourself with a PIN?',
  water: (t) => /yes|both|can use/i.test(t) ? { water: 'Customer’s water and power' } : /no|bring/i.test(t) ? { water: 'Detailer brings everything' } : 'Yes or no?',
  extraPref: (t) => { const v = pick(PREFS, t) || (/approve|auto|20|go ahead/i.test(t) ? PREFS[0] : /ask|text me|check with/i.test(t) ? PREFS[1] : /don.?t|nothing|none|^no\b/i.test(t) ? PREFS[2] : null); return v ? { extraPref: v } : 'Pick one of the three options.' },
  parked: (t) => /street|curb/i.test(t) ? "Because of local rules we can't wash cars parked on public streets. A driveway, garage, or a workplace or building lot works. Where else could it be?" : pick(PLACES, t) ? { parked: pick(PLACES, t) } : extract(t).parked ? { parked: extract(t).parked } : 'Pick the closest option.',
  permission: (t) => /don.?t have|no permission|not allowed/i.test(t) ? { parked: undefined, permission: undefined, noPerm: true } : /permission|have|yes|get it|will|check|still/i.test(t) ? { permission: /get|will|check/i.test(t) ? PERM_LATER : 'Confirmed by customer' } : 'Do you have permission, or will you get it first?',
  day: (t) => { const v = pick(DAYS, t) || extract(t).day; return v ? { day: v } : 'Pick one of the days below.' },
  window: (t) => { const v = pick(WINDOWS, t) || extract(t).window; return v ? { window: v } : 'Pick a 2-hour window, or stay flexible.' },
  name: (t) => t.trim().length > 1 ? { name: t.trim() } : 'What should we call you?',
  address: (t) => t.trim().length > 5 ? { address: t.trim(), ...(place(t) && !place(t).out ? place(t) : {}) } : 'I need a street address to send your washer.',
  email: (t) => !t.trim() ? { email: undefined } : /^\S+@\S+\.\S+$/.test(t.trim()) ? { email: t.trim() } : 'That email doesn’t look right.',
  note: (t) => ({ note: t.trim() || undefined }),
}
/* M-5.11 */
F.company = (t) => ({ company: t.trim() || undefined })
const OPTS = { top: TOPS, finish: FINISH, access: ACCESS, size: SIZES, condition: COND, service: Object.values(SERVICES).map((v) => v.name), addon: ADDONS, water: ['Yes, they can use both', 'No, please bring everything'], extraPref: PREFS, parked: PLACES, permission: ['I have permission', 'I’ll get it before the wash', 'I don’t have permission'], day: DAYS, window: WINDOWS }
const INPUT = {
  phone: { type: 'tel', name: 'tel', inputMode: 'tel', autoComplete: 'tel', placeholder: 'Your mobile number' },
  zip: { name: 'postal-code', autoComplete: 'postal-code', placeholder: 'City or ZIP code' },
  car: { name: 'car', autoComplete: 'off', placeholder: 'White Tesla Model Y', autoCapitalize: 'words' },
  plate: { name: 'plate', autoComplete: 'off', placeholder: '8ABC123', autoCapitalize: 'characters' },
  name: { name: 'name', autoComplete: 'name', placeholder: 'Jane D.', autoCapitalize: 'words' },
  address: { name: 'street-address', autoComplete: 'street-address', placeholder: 'Street address, city', autoCapitalize: 'words' },
  email: { type: 'email', name: 'email', inputMode: 'email', autoComplete: 'email', placeholder: 'For your receipt, reminders and live updates' },
  company: { name: 'organization', autoComplete: 'organization', placeholder: 'Acme Inc.', autoCapitalize: 'words' },
  note: { name: 'note', autoComplete: 'off', placeholder: 'Optional: gate code, parking spot' },
  verified: { name: 'one-time-code', inputMode: 'numeric', autoComplete: 'one-time-code', placeholder: '6-digit code' },
  details: { name: 'details', autoComplete: 'off', placeholder: 'Name, street address, where the car is', autoCapitalize: 'words' },
}
/* kind: data = one thing to type or say; form = a few fields together; choice = tap is the answer; confirm = pay or send */
const STEPS = [
  { key: 'phone', kind: 'data', ask: (d) => Object.keys(d).length ? 'What mobile number should we text your updates to?' : `Hi! I'm the ${NAME} assistant. I can get you a price and request a wash in about a minute.\n\nFirst, what's your mobile number? We'll text you updates about your wash.` },
  { key: 'zip', kind: 'data', ask: () => 'What’s your ZIP code? A city name works too.' },
  /* outside the pilot: inside the Bay Area we still take the request with an estimate and the team confirms by text; further away it is the waitlist */
  { key: 'outAck', kind: 'choice', need: (d) => d.out, ask: (d) => d.bay ? `We don't have washers on call in ${d.zip} yet, so I can't give you a final price there. I can still take your request with an estimate, and our team will text you a confirmed price and washer.` : `We're not washing in ${d.zip} yet. We're starting in Palo Alto and Redwood City. Want a text when we get to you?`,
    quick: (d) => d.bay ? ['Continue with an estimate', 'Join the waitlist', 'Try another ZIP'] : ['Join the waitlist', 'Try another ZIP'],
    parse: (t, d) => /estimate|continue/i.test(t) && d.bay ? { outAck: true, area: /^\d/.test(d.zip) ? 'ZIP ' + d.zip : d.zip } : /join|wait|yes/i.test(t) ? { goto: 'waitlist' } : place(t) && !place(t).out ? { ...place(t), out: undefined, bay: undefined } : { zip: undefined, out: undefined, bay: undefined } },
  { key: 'vehicle', kind: 'form', fields: ['size', 'car', 'plate'], done: (d) => !!(d.size && d.car && d.plate), ask: (d) => d.car && !d.plate ? `Thanks. What's the license plate of your ${d.car}? Your washer uses it to find the right car.` : `${d.out ? 'Got it.' : `Great, we're in ${d.area}.`} What kind of vehicle is it? I also need the make, model, color and license plate so your washer finds the right car.`,
    parse: (t, d) => { const e = extract(t); if (e.size || e.car || e.plate) return {}; if (d && d.car && !d.plate && PLATE_OK(t)) return { plate: t.trim().toUpperCase() }; return t.trim().length > 3 ? { car: t.trim() } : 'Tell me the vehicle type, the make, model and color, and the license plate.' } },
  { key: 'top', kind: 'choice', need: (d) => d.car && (CONV_ONLY.test(d.car) || CONV_BOTH.test(d.car)), quick: (d) => CONV_ONLY.test(d.car) ? ['Fabric top', 'Hard top'] : TOPS,
    ask: (d) => CONV_ONLY.test(d.car) ? `Nice. Is the top of your ${d.car.replace(/^(white|black|grey|gray|silver|blue|red|green)\s+/i, '')} fabric or hard?` : 'Nice. Is it a convertible?',
    parse: (t) => /^fabric/i.test(t) ? { top: TOPS[0] } : /^hard/i.test(t) ? { top: TOPS[1] } : F.top(t) },
  { key: 'finish', kind: 'choice', need: (d) => d.car && (LUX.test(d.car) || d.top === TOPS[0]), quick: () => FINISH,
    ask: (d) => (d.top === TOPS[0] ? 'Got it. Fabric tops need a special cleaner and hand drying, so your car is in our Special care group: we only send washers who take Special care jobs.\n\n' : '') + 'Does the car have a special paint or coating?' },
  { key: 'condition', kind: 'choice', ask: (d) => (special(d) && d.finish ? 'Thanks. Saved to your car: Special care' + (d.top === TOPS[0] ? ' · fabric top' : '') + (d.finish && d.finish !== FINISH[3] ? ' · ' + d.finish.toLowerCase() : '') + '.\n\n' : '') + 'How does your car look right now?' },
  { key: 'service', kind: 'choice', cards: 1, rich: 'services', ask: (d) => `${d.condition === COND[0] ? 'Your car just needs a refresh.' : d.condition === COND[1] ? 'Thanks.' : 'A deep clean needs more than a waterless wash.'} We found 2 services that fit your ${d.size || 'car'}${special(d) ? ', both in their Special care version' : ''}. Which one would you like?` },
  { key: 'extras', kind: 'multi', need: (d) => d.service === 'exterior', done: (d) => d.extras !== undefined, ask: () => 'A Quick Exterior Wash covers the outside only. Want to add anything? Pick as many as you like.' },
  /* M-32.3: asked once at booking; "Ask me first" is the default */
  { key: 'extraPref', kind: 'choice', need: (d) => d.service === 'exterior', ask: () => 'One more thing. If the car turns out dirtier than described, your washer may suggest a more thorough wash for up to $20 extra. What should we do then?' },
  { key: 'water', kind: 'choice', need: (d) => d.service === 'mobile', ask: () => 'Can your detailer use your water and electricity? If yes, you get $10 off.' },
  /* M-18.4: no amount here. The team sets it and asks first; nothing is added without a yes */
  { key: 'heavy', kind: 'choice', need: (d) => !!d.heavyKind && inside(d), quick: () => [HEAVY_OK, HEAVY_NO],
    ask: (d) => `You mentioned ${d.heavyKind}. That is a special job and may cost extra. Our team sets the amount and asks you first; nothing is added without your yes.`,
    parse: (t) => /^(ok|yes|ask|sure)/i.test(t.trim()) ? { heavy: 'ask' } : /^(no|leave|don|skip)/i.test(t.trim()) ? { heavy: 'no' } : 'OK to be asked first, or leave it out?' },
  { key: 'parked', kind: 'choice', need: (d) => d.service !== 'shop', ask: (d) => d.service === 'exterior' ? 'Where will the car be parked? The wash is waterless, so we can do it at home, at work or while you shop. Please leave a little space: one person should be able to walk around your car easily.' : 'Where will the car be parked? Your detailer needs some room around the car.' },
  { key: 'permission', kind: 'choice', need: (d) => d.parked && d.parked !== PLACES[0] && d.service !== 'shop', quick: (d) => d.permOld ? ['Yes, still OK', 'I’ll check before the wash', 'I don’t have permission'] : OPTS.permission,
    /* M-2.10 (Later): a saved permission older than 6 months is asked again */
    ask: (d) => d.permOld ? `It’s been more than 6 months since you confirmed permission for this lot (last confirmed ${d.permOld}). Is it still OK?` : 'Do you have permission for a wash in that lot? If the building, employer or property owner needs to approve it, that has to happen before the wash.' },
  /* the inside means the car gets opened: how, and the valuables notice (stored with the time) */
  { key: 'access', kind: 'choice', need: (d) => inside(d), ask: () => 'The car needs to be unlocked for the inside. Can you unlock it remotely, like with the Tesla app?' },
  { key: 'valuables', kind: 'choice', need: (d) => inside(d), quick: () => [VALUABLES],
    ask: (d) => (d.access === ACCESS[0] ? 'We’ll text you when your washer is ready for the inside, so you can unlock it. Please keep an eye on your messages.' : 'Your washer asks for a 4-digit start PIN before opening the car. You’ll see it in your app; share it only with them.') + `\n\n${NAME} is a marketplace that connects you with independent washers. Please remove valuables and personal items before the wash.`,
    parse: (t) => /understand|remove|ok|yes|got it/i.test(t) ? { valuables: 'Removing valuables', valuablesAt: new Date().toISOString() } : 'Please confirm you’ll remove valuables from the car.' },
  { key: 'when', kind: 'pick', done: (d) => !!(d.day && d.window), ask: (d) => d.service === 'shop' ? 'When would you like to bring the car to the shop? Pick a day and a window, or stay flexible.' : 'When works for you? Pick a day and a 2-hour window, or stay flexible. You can book up to a week ahead; for a later date we’ll email you when booking opens.',
    parse: (t) => { const e = extract(t); return e.day || e.window ? {} : 'Pick a day and a time below.' } },
  { key: 'priceOk', kind: 'choice', rich: 'price', quick: (d) => [d.out || net(d) === null || d.service === 'shop' ? 'Continue' : 'Book now · $' + net(d), 'Change service', ...(d.window && d.window !== 'Flexible' && cheaper(d) ? [d.askedLower ? moveTo(d) : 'Is there a lower price?'] : [])],
    ask: (d) => { const where = d.out ? 'In the Bay Area' : `Around ${d.area}`, extra = d.service === 'exterior' && d.addon && d.addon !== ADDONS[2] ? ' with ' + (d.addon === ADDONS[0] ? 'a quick interior' : 'interior windows') : d.service === 'mobile' && /customer/i.test(d.water || '') ? ', $10 off for using your water and power' : ''
      if (d.service === 'shop') return net(d) ? `${where}, a full detail at a shop usually costs ${SERVICES.shop.market}. With ${NAME} it's ${priceFor(d)} for your sedan at a partner shop. We book the shop for you and text you the time.` : `${where}, a full detail at a shop usually costs ${SERVICES.shop.market}. Our partner shop prices an ${d.size} by quote: we'll text you the exact price before anything is booked, and you can say no.`
      const who = d.service === 'exterior' ? 'mobile washers usually charge $85–125 for an exterior-only wash' : `mobile detailers usually charge ${SERVICES.mobile.market}`
      return d.out ? `${where}, ${who}. Your estimated ${NAME} price is ${priceFor(d)} for ${SERVICES[d.service].name} on your ${d.size}${extra}. Our team texts you a confirmed price and washer before anything is booked.` : `${where}, ${who}. Your ${NAME} price is ${priceFor(d)} for ${SERVICES[d.service].name} on your ${d.size}${extra}. This is your final price, no hidden fees.` },
    parse: (t, d) => /change/i.test(t) ? { service: undefined, extras: undefined, water: undefined } : /^move to|^yes,? move/i.test(t) && cheaper(d) ? { window: cheaper(d), lowered: true, askedLower: undefined } : /pay|book|good|ok|yes|sounds|fine|great|continue/i.test(t) ? { priceOk: true, lockedAt: Date.now() } : 'Is that price good, or would you like another service?' },
  { key: 'details', kind: 'data', fields: ['name', 'address', 'note'], done: (d) => !!(d.name && (d.address || d.service === 'shop') && d.terms), ask: (d) => d.service === 'shop' ? 'Almost done. What’s your name?' : 'Almost done. What’s your name, and where exactly is the car? You can say it all at once, like “Maria Lopez, 250 University Ave, office lot spot 12”.',
    parse: (t, d) => { const e = extract(t), o = { terms: true }
      const ad = e.address, nm = e.name || (ad ? t.slice(0, t.indexOf(ad)).replace(/[,.\s]+$/, '').trim() : t.split(',')[0].trim())
      if (nm && nm.length > 1 && !/\d/.test(nm)) o.name = nm.replace(/^(my name is|i am|i'm|this is)\s+/i, '')
      if (ad) { const [street, tail] = ad.split(/,\s*/), city = tail && place(tail) && !place(tail).out ? tail.trim() : null
        o.address = street.trim() + ', ' + (city || d.area || 'Palo Alto')
        const rest = ((city ? '' : (tail || '')) + t.slice(t.indexOf(ad) + ad.length)).replace(/^[,.\s]+/, '').trim(); if (rest) o.note = rest.replace(/^\w/, (c) => c.toUpperCase()) }
      if (!o.name && !d.name) return 'What’s your name? Then where the car is.'
      if (!o.address && !d.address && d.service !== 'shop') return 'Thanks' + (o.name ? ', ' + o.name.split(' ')[0] : '') + '. What’s the street address?'
      return o } },
  /* G1: the number is confirmed with a texted code just before paying; this also opens the profile. Sample: any 6 digits except 000000 */
  { key: 'verified', kind: 'data', done: (d) => !!d.verified, quick: () => ['Text me a new code'],
    ask: (d) => `Almost there. We texted a 6-digit code to ${d.phone} to confirm it’s your number. Type it here.\n\n(Sample: any 6 digits except 000000.)`,
    parse: (t) => /new code|resend|didn/i.test(t) ? 'Sent a new code. It can take up to 30 seconds.' : /^\s*\d{6}\s*$/.test(t) ? (t.trim() === '000000' ? 'That code isn’t right. Try again, or tap “Text me a new code”.' : { verified: true }) : 'Type the 6-digit code we texted you.' },
  { key: 'confirmed', kind: 'confirm', rich: 'review', quick: (d) => byCard(d) ? ['Add card, pay after the wash', 'Pay with Apple Pay or Google Pay'] : ['Send request'],
    ask: (d) => d.out ? 'No payment now. Send your request and our team will text you a confirmed price and washer, usually within a few hours.' : byCard(d) ? 'Last step. Check your request, add a tip if you like, and pick how to pay. Your card is only charged after the wash. Cancelling before the wash starts is free.' : 'No card or payment now. Send your request and our team will message you options and a price.',
    parse: (t) => /apple|google|wallet/i.test(t) ? { confirmed: true, pay: 'Wallet on this device' } : /card|send|request|yes|confirm|pay/i.test(t) ? { confirmed: true, pay: (t.match(/(Visa|Mastercard|Amex|Card) ending \d{4}/) || ['Card'])[0] } : 'Add a card to send your request, or tap any line in the request to change it.' },
]
const cheaper = (d) => { const ws = ['12–2 PM', '2–4 PM'].filter((w) => w !== d.window && slot(d, w) < slot(d) && openAt(d.day, w)); return ws.length ? ws.sort((a, b) => slot(d, a) - slot(d, b))[0] : null }
/* S-21.4: no codes; the answer names the cheapest 2-hour window that day */
const moveTo = (d) => `Move to ${cheaper(d)} · $${net(d, cheaper(d))}`
const DEALQ = /\b(discounts?|coupons?|promos?|promo ?codes?|vouchers?|lower price|cheaper)\b/i
/* M-23.6: how each step is announced to a screen reader */
const STEPNAME = { phone: 'your mobile number', zip: 'your area', outAck: 'outside the pilot area', vehicle: 'your vehicle', top: 'convertible top', finish: 'paint and coating', condition: 'how the car looks', service: 'choose a service', extras: 'add-ons', extraPref: 'if the car is dirtier than described', water: 'water and power', heavy: 'special job', parked: 'where the car is parked', permission: 'permission for the lot', access: 'unlocking the car', valuables: 'valuables', when: 'day and time', priceOk: 'your price', details: 'name and address', verified: 'confirm your number', confirmed: 'review and book' }
/* S-21.2 / S-23.4 (Phase 2): sample Spanish for every step of the booking chat. The answers are stored in English (the rules read them); only what is shown is translated */
const SPANISH = /(^|[^a-z])(hola|buenos d[ií]as|buenas|quiero|necesito|lavar|lavado|coche|carro|espa[nñ]ol|por favor|gracias|cu[aá]nto)([^a-z]|$)/i
const ES_SVC = { exterior: ['Lavado exterior rápido', 'Lavado a mano sin agua del exterior, donde esté estacionado tu auto.', '30–45 min'], mobile: ['Detallado móvil', 'Detallado por dentro y por fuera en tu lugar, con hidrolavadora: manchas, asientos, piel, cera.', '2.5–4 horas'], shop: ['Taller de detallado', 'Detallado completo en un taller asociado, como limpieza del motor. Lo reservamos por ti.', 'Medio día o más'] }
const ES_HEAVY = { 'heavy pet hair': 'mucho pelo de mascota', 'a strong odor': 'un olor fuerte', mold: 'moho' }
const ESD = {
  /* options */
  Sedan: 'Sedán', 'Large SUV or truck': 'SUV grande o camioneta',
  'Light dust, just needs a refresh': 'Polvo ligero, solo una refrescada', 'Everyday dirt inside and out': 'Suciedad de todos los días, por dentro y por fuera', 'Needs a deep clean': 'Necesita una limpieza profunda',
  'Basically clean. It just wants to sparkle.': 'Casi limpio. Solo le falta brillar.', 'Crumbs, coffee, life.': 'Migajas, café, la vida.', 'Mud, pet hair, mystery stains. We don’t judge.': 'Lodo, pelo de mascota, manchas misteriosas. No juzgamos.',
  'Add a quick interior': 'Agregar interior rápido', 'Add interior windows': 'Agregar vidrios interiores', 'No thanks, exterior only': 'No, gracias, solo el exterior',
  'Home driveway or garage': 'Entrada o garaje de casa', 'Apartment or condo parking': 'Estacionamiento de apartamento o condominio', 'Workplace parking': 'Estacionamiento del trabajo', 'Shopping center or other private lot': 'Centro comercial u otro estacionamiento privado', 'Street parking': 'En la calle', 'Partner shop': 'Taller asociado',
  Flexible: 'Flexible', 'Any time that day': 'A cualquier hora de ese día', 'any time': 'a cualquier hora',
  'Yes, I can unlock it remotely': 'Sí, puedo abrirlo a distancia', 'I’ll open the car (PIN required)': 'Yo abro el auto (se requiere PIN)',
  'Yes, fabric top': 'Sí, techo de lona', 'Yes, hard top': 'Sí, techo rígido', No: 'No', 'Fabric top': 'Techo de lona', 'Hard top': 'Techo rígido',
  'Matte paint': 'Pintura mate', 'Wrap or PPF': 'Vinil o PPF', 'Ceramic coating': 'Recubrimiento cerámico', 'No special finish': 'Sin acabado especial', 'Not sure, I’ll send a photo': 'No estoy seguro, enviaré una foto',
  'I understand, I’ll remove valuables': 'Entiendo, retiraré los objetos de valor', 'Removing valuables': 'Retiraré los objetos de valor',
  'Approve up to $20 automatically': 'Aprobar hasta $20 automáticamente', 'Ask me first': 'Pregúntenme primero', 'Don’t add anything': 'No agreguen nada',
  'You get a text with the amount': 'Recibes un mensaje con el monto', 'Default · we text you before anything is added': 'Predeterminado · te escribimos antes de agregar algo', 'The wash is done as booked': 'El lavado se hace como se reservó',
  'OK, ask me first': 'De acuerdo, pregúntenme primero', 'Leave it out': 'Déjenlo fuera', 'Left out': 'Se dejó fuera',
  'Yes, they can use both': 'Sí, pueden usar los dos', 'No, please bring everything': 'No, por favor traigan todo', 'Customer’s water and power': 'Agua y electricidad del cliente', 'Detailer brings everything': 'El detallador trae todo',
  'I have permission': 'Tengo permiso', 'I’ll get it before the wash': 'Lo conseguiré antes del lavado', 'I don’t have permission': 'No tengo permiso', 'Yes, still OK': 'Sí, sigue vigente', 'I’ll check before the wash': 'Lo confirmaré antes del lavado',
  'Confirmed by customer': 'Confirmado por el cliente', 'Will confirm before the wash': 'Se confirmará antes del lavado', 'You’ll confirm before the wash': 'Lo confirmarás antes del lavado',
  'Continue with an estimate': 'Continuar con un estimado', 'Join the waitlist': 'Unirme a la lista de espera', 'Try another ZIP': 'Probar otro código postal',
  Continue: 'Continuar', 'Change service': 'Cambiar de servicio', 'Is there a lower price?': '¿Hay un precio más bajo?', 'Text me a new code': 'Envíenme un código nuevo', 'Send request': 'Enviar solicitud',
  'Add a card': 'Agregar una tarjeta', 'Add a different card': 'Agregar otra tarjeta', 'Apple Pay or Google Pay': 'Apple Pay o Google Pay', 'Apple Pay added': 'Apple Pay agregado', 'Yes, start over': 'Sí, empezar de nuevo', 'Keep going': 'Seguir',
  'Quick interior': 'Interior rápido', 'Vacuum, wipe-down and inside windows': 'Aspirado, limpieza de superficies y vidrios interiores', 'Interior windows': 'Vidrios interiores', 'Inside glass only': 'Solo los vidrios por dentro', None: 'Ninguno',
  'Quick Exterior Wash': ES_SVC.exterior[0], 'Mobile Detailing': ES_SVC.mobile[0], 'Detail Shop': ES_SVC.shop[0], Quote: 'Cotización',
  'Earliest available': 'Lo más pronto posible', 'A later date': 'Una fecha posterior', 'Pick another time': 'Elegir otra hora', 'Book this': 'Reservar este', 'Add another car': 'Agregar otro auto', 'Yes, Marco first': 'Sí, primero Marco', 'Anyone is fine': 'Cualquiera está bien', Yes: 'Sí', 'Not now': 'Ahora no',
  /* labels */
  Top: 'Techo', Finish: 'Acabado', 'Add-ons': 'Extras', Tip: 'Propina', Unlock: 'Apertura', Valuables: 'Objetos de valor', 'Receipt for': 'Recibo a nombre de', 'Mobile number': 'Número de celular', Area: 'Zona', 'Vehicle type': 'Tipo de vehículo', Car: 'Auto', 'License plate': 'Placa', Condition: 'Estado', Service: 'Servicio', 'Add-on': 'Extra', 'Water and power': 'Agua y electricidad', 'If dirtier': 'Si está más sucio', 'Special job': 'Trabajo especial', Parked: 'Estacionado', Permission: 'Permiso', Day: 'Día', Time: 'Hora', Name: 'Nombre', Address: 'Dirección', Email: 'Correo', 'Access note': 'Nota de acceso',
  Wash: 'Lavado', When: 'Cuándo', Where: 'Dónde', 'Choose one': 'Elige una opción', Payment: 'Pago', 'Ready?': '¿Listo?', Confirm: 'Confirmar', 'Pick any': 'Elige los que quieras', 'Your saved cars': 'Tus autos guardados', 'Nearest available': 'Horarios más cercanos', 'No washer free yet': 'Aún no hay lavador libre', Limited: 'Limitado',
  'Make, model and color': 'Marca, modelo y color', 'Company name for the receipt': 'Nombre de la empresa para el recibo', 'Need a business receipt?': '¿Necesitas un recibo de empresa?', 'Use my current location': 'Usar mi ubicación actual', 'Finding you…': 'Buscándote…', 'Fill in a form instead': 'Mejor llenar un formulario', '← Back to the form': '← Volver al formulario',
  'Check your request': 'Revisa tu solicitud', Edit: 'Editar', 'Your water and power': 'Tu agua y electricidad', 'Credit, applied automatically': 'Crédito, aplicado automáticamente', 'Tip, 100% to your washer': 'Propina, 100% para tu lavador', Total: 'Total', Estimate: 'Estimado', 'Your price': 'Tu precio', 'Add a tip (optional)': 'Agrega una propina (opcional)', 'No tip': 'Sin propina',
  '100% goes to your washer. Charged with the wash, after it’s done. We won’t ask again after the wash; you can add more if you like.': 'El 100% es para tu lavador. Se cobra con el lavado, cuando termina. No volveremos a preguntar después del lavado; puedes agregar más si quieres.',
  'Tick the box above to continue.': 'Marca la casilla de arriba para continuar.', 'Our team asks you first': 'Nuestro equipo te pregunta primero', 'Special care': 'Cuidado especial', Recommended: 'Recomendado', 'Your answer': 'Tu respuesta', 'Your words': 'Tus palabras',
  'Locked when you book. No hidden fees.': 'Se fija al reservar. Sin cargos ocultos.', 'A great price for inside and outside cleaning!': '¡Un gran precio por la limpieza interior y exterior!', 'Prices shown for a morning slot; they change with the time you pick and are locked when you book.': 'Precios para un horario de la mañana; cambian según la hora que elijas y se fijan al reservar.', 'Compare with detailing →': 'Comparar con el detallado →',
  'Charged after the wash': 'Se cobra después del lavado', 'Track this wash →': 'Sigue este lavado →', 'Book a wash': 'Reserva un lavado', 'My request': 'Mi solicitud', 'Your request': 'Tu solicitud', 'Back to where you were': 'Volver a donde estabas',
  'Fills in as you answer. Click a line to change it.': 'Se llena con tus respuestas. Haz clic en una línea para cambiarla.', 'What you’ve told us so far. Tap a line to change it.': 'Lo que nos has dicho hasta ahora. Toca una línea para cambiarla.', 'Nothing yet. Your answers show up here as you go, and you can change any of them.': 'Aún nada. Tus respuestas aparecen aquí conforme avanzas, y puedes cambiar cualquiera.',
  'Your card is only charged after the wash. Free to cancel before the wash starts.': 'Tu tarjeta solo se cobra después del lavado. Cancelar antes de que empiece el lavado es gratis.', 'No card or payment in this chat. Our team will message you options and a price.': 'Sin tarjeta ni pago en este chat. Nuestro equipo te enviará opciones y un precio.',
  'Type an answer or a question': 'Escribe una respuesta o una pregunta', 'Or just type it here': 'O escríbelo aquí', 'Request sent': 'Solicitud enviada', 'Your mobile number': 'Tu número de celular', 'City or ZIP code': 'Ciudad o código postal', '6-digit code': 'Código de 6 dígitos', 'Street address, city': 'Calle y número, ciudad', 'Optional: gate code, parking spot': 'Opcional: código del portón, lugar de estacionamiento', 'For your receipt, reminders and live updates': 'Para tu recibo, recordatorios y avisos',
  'Text me updates about my wash. Message and data rates may apply. Reply STOP to opt out.': 'Envíenme mensajes sobre mi lavado. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar.',
  'Choose a service above': 'Elige un servicio arriba', 'Can we also send you notifications about your wash?': '¿También podemos enviarte notificaciones sobre tu lavado?',
  /* what the assistant says when an answer does not fit */
  'That doesn’t look like a 10-digit mobile number. Try again?': 'Eso no parece un número de celular de 10 dígitos. ¿Lo intentas de nuevo?', 'Which city or ZIP code is the car in? For example Palo Alto or 94301.': '¿En qué ciudad o código postal está el auto? Por ejemplo, Palo Alto o 94301.',
  'Pick sedan, SUV, or large SUV or truck.': 'Elige sedán, SUV, o SUV grande o camioneta.', 'Tell me the make, model and color.': 'Dime la marca, el modelo y el color.', 'Add the license plate: 2 to 8 letters and numbers.': 'Agrega la placa: de 2 a 8 letras y números.', 'Pick the one that fits best.': 'Elige la que mejor lo describa.', 'Choose one of the three services above.': 'Elige uno de los tres servicios de arriba.',
  'Tell me the vehicle type, the make, model and color, and the license plate.': 'Dime el tipo de vehículo, la marca, el modelo, el color y la placa.', 'Fabric top, hard top, or not a convertible?': '¿Techo de lona, techo rígido, o no es convertible?', 'Pick the closest one, or “Not sure”.': 'Elige el más parecido, o “No estoy seguro”.',
  'Can you unlock it remotely, or will you open it yourself with a PIN?': '¿Puedes abrirlo a distancia, o lo abres tú con un PIN?', 'Yes or no?': '¿Sí o no?', 'Pick one of the three options.': 'Elige una de las tres opciones.', 'Pick the closest option.': 'Elige la opción más parecida.',
  "Because of local rules we can't wash cars parked on public streets. A driveway, garage, or a workplace or building lot works. Where else could it be?": 'Por las reglas locales no podemos lavar autos estacionados en la vía pública. Sirve una entrada, un garaje, o el estacionamiento de un trabajo o edificio. ¿En qué otro lugar podría estar?',
  'Do you have permission, or will you get it first?': '¿Tienes permiso, o lo conseguirás antes?', 'Pick one of the days below.': 'Elige uno de los días de abajo.', 'Pick a 2-hour window, or stay flexible.': 'Elige un horario de 2 horas, o déjalo flexible.', 'Pick a day and a time below.': 'Elige un día y una hora abajo.',
  'What should we call you?': '¿Cómo te llamas?', 'I need a street address to send your washer.': 'Necesito una dirección para enviar a tu lavador.', 'That email doesn’t look right.': 'Ese correo no parece correcto.', 'OK to be asked first, or leave it out?': '¿Te preguntamos primero, o lo dejamos fuera?',
  'Please confirm you’ll remove valuables from the car.': 'Confirma que retirarás los objetos de valor del auto.', 'Is that price good, or would you like another service?': '¿Te parece bien ese precio, o prefieres otro servicio?', 'What’s your name? Then where the car is.': '¿Cómo te llamas? Luego, dónde está el auto.',
  'Sent a new code. It can take up to 30 seconds.': 'Enviamos un código nuevo. Puede tardar hasta 30 segundos.', 'That code isn’t right. Try again, or tap “Text me a new code”.': 'Ese código no es correcto. Inténtalo de nuevo, o toca “Envíenme un código nuevo”.', 'Type the 6-digit code we texted you.': 'Escribe el código de 6 dígitos que te enviamos.',
  'Add a card to send your request, or tap any line in the request to change it.': 'Agrega una tarjeta para enviar tu solicitud, o toca cualquier línea de la solicitud para cambiarla.',
  'Pick the vehicle type.': 'Elige el tipo de vehículo.', 'Add the make, model and color.': 'Agrega la marca, el modelo y el color.', 'Add your name.': 'Agrega tu nombre.', 'Add the street address and city.': 'Agrega la calle, el número y la ciudad.',
}
const ES_DOW = { Mon: 'lun', Tue: 'mar', Wed: 'mié', Thu: 'jue', Fri: 'vie', Sat: 'sáb', Sun: 'dom' }, ES_MON = { Jan: 'ene', Feb: 'feb', Mar: 'mar', Apr: 'abr', May: 'may', Jun: 'jun', Jul: 'jul', Aug: 'ago', Sep: 'sep', Oct: 'oct', Nov: 'nov', Dec: 'dic' }
/* one shown string: the dictionary, then days and the few strings that carry a number */
const es1 = (x) => { if (typeof x !== 'string') return x; if (ESD[x]) return ESD[x]; let m
  if (x === 'Today') return 'Hoy'; if (x === 'Tomorrow') return 'Mañana'
  if ((m = x.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), ([A-Z][a-z]{2}) (\d+)$/))) return `${ES_DOW[m[1]]}, ${m[3]} ${ES_MON[m[2]] || m[2]}`
  if ((m = x.match(/^Book now · (\$\d+)$/))) return 'Reservar · ' + m[1]
  if ((m = x.match(/^Move to (.+) · (\$\d+)$/))) return `Cambiar a ${m[1]} · ${m[2]}`
  if ((m = x.match(/^(Pay|Paying) with (.+)$/))) return (m[1] === 'Pay' ? 'Pagar con ' : 'Pago con ') + es1(m[2])
  if ((m = x.match(/^Card added: (.+)$/))) return 'Tarjeta agregada: ' + es1(m[1])
  if ((m = x.match(/^(.+) ending (\d{4})$/))) return `${m[1]} terminada en ${m[2]}`
  if ((m = x.match(/^Use (.+)$/))) return 'Usar ' + m[1]
  if ((m = x.match(/^about (\$.+)$/))) return 'aprox. ' + m[1]; if ((m = x.match(/^from (\$.+)$/))) return 'desde ' + m[1]
  if ((m = x.match(/^(.+) · our team asks you first$/))) return (ES_HEAVY[m[1]] || m[1]) + ' · nuestro equipo te pregunta primero'
  return x }
/* a shown value made of several parts: "SUV, White Tesla Model Y", "Tomorrow, 10 AM–12 PM", "Quick interior + Interior windows" */
const esV = (x) => typeof x !== 'string' ? x : es1(x) !== x ? es1(x) : x.split(/(, | \+ | · )/).map(es1).join('')
const ES_ASK = {
  phone: (d, again) => again || Object.keys(d).length ? 'Para empezar, ¿cuál es tu número de celular? Te enviaremos mensajes sobre tu lavado.' : `¡Hola! Soy el asistente de ${NAME}. Puedo darte un precio y pedir tu lavado en cerca de un minuto.\n\nPara empezar, ¿cuál es tu número de celular? Te enviaremos mensajes sobre tu lavado.`,
  zip: () => '¿Cuál es tu código postal? También puedes escribir la ciudad.',
  outAck: (d) => d.bay ? `Todavía no tenemos lavadores disponibles en ${d.zip}, así que no puedo darte un precio final ahí. Puedo tomar tu solicitud con un estimado, y nuestro equipo te enviará por mensaje el precio confirmado y tu lavador.` : `Todavía no lavamos en ${d.zip}. Estamos empezando en Palo Alto y Redwood City. ¿Quieres un mensaje cuando lleguemos a tu zona?`,
  vehicle: (d) => d.car && !d.plate ? `Gracias. ¿Cuál es la placa de tu ${d.car}? Tu lavador la usa para encontrar el auto correcto.` : `${d.out ? 'Entendido.' : `Perfecto, sí lavamos en ${d.area}.`} ¿Qué tipo de vehículo es? También necesito la marca, el modelo, el color y la placa para que tu lavador encuentre el auto correcto.`,
  top: (d) => CONV_ONLY.test(d.car) ? `Qué bien. ¿El techo de tu ${d.car.replace(/^(white|black|grey|gray|silver|blue|red|green)\s+/i, '')} es de lona o rígido?` : 'Qué bien. ¿Es convertible?',
  finish: (d) => (d.top === TOPS[0] ? 'Entendido. Los techos de lona necesitan un limpiador especial y secado a mano, así que tu auto queda en nuestro grupo de Cuidado especial: solo enviamos lavadores que aceptan trabajos de Cuidado especial.\n\n' : '') + '¿El auto tiene una pintura o un recubrimiento especial?',
  condition: (d) => (special(d) && d.finish ? 'Gracias. Guardado en tu auto: Cuidado especial' + (d.top === TOPS[0] ? ' · techo de lona' : '') + (d.finish && d.finish !== FINISH[3] ? ' · ' + es1(d.finish).toLowerCase() : '') + '.\n\n' : '') + '¿Cómo está tu auto ahora?',
  service: (d) => `${d.condition === COND[0] ? 'Tu auto solo necesita una refrescada.' : d.condition === COND[1] ? 'Gracias.' : 'Una limpieza profunda necesita más que un lavado sin agua.'} Encontramos 2 servicios para tu ${d.size ? es1(d.size) : 'auto'}${special(d) ? ', los dos en su versión de Cuidado especial' : ''}. ¿Cuál prefieres?`,
  extras: () => `El ${ES_SVC.exterior[0]} cubre solo el exterior. ¿Quieres agregar algo? Elige todos los que quieras.`,
  extraPref: () => 'Una cosa más. Si el auto resulta estar más sucio de lo descrito, tu lavador puede sugerir un lavado más a fondo por hasta $20 extra. ¿Qué hacemos en ese caso?',
  water: () => '¿Tu detallador puede usar tu agua y tu electricidad? Si es así, tienes $10 de descuento.',
  heavy: (d) => `Mencionaste ${ES_HEAVY[d.heavyKind] || d.heavyKind}. Es un trabajo especial y puede costar extra. Nuestro equipo fija el monto y te pregunta primero; no se agrega nada sin tu sí.`,
  parked: (d) => d.service === 'exterior' ? '¿Dónde estará estacionado el auto? El lavado es sin agua, así que podemos hacerlo en casa, en el trabajo o mientras haces compras. Deja un poco de espacio: una persona debe poder caminar alrededor del auto con facilidad.' : '¿Dónde estará estacionado el auto? Tu detallador necesita algo de espacio alrededor del auto.',
  permission: (d) => d.permOld ? `Han pasado más de 6 meses desde que confirmaste el permiso para este estacionamiento (última confirmación: ${d.permOld}). ¿Sigue vigente?` : '¿Tienes permiso para un lavado en ese estacionamiento? Si el edificio, tu empleador o el dueño de la propiedad debe aprobarlo, tiene que ser antes del lavado.',
  access: () => 'Para el interior, el auto tiene que estar abierto. ¿Puedes abrirlo a distancia, por ejemplo con la app de Tesla?',
  valuables: (d) => (d.access === ACCESS[0] ? 'Te enviaremos un mensaje cuando tu lavador esté listo para el interior, para que lo abras. Mantente pendiente de tus mensajes.' : 'Tu lavador te pide un PIN de inicio de 4 dígitos antes de abrir el auto. Lo verás en tu app; compártelo solo con esa persona.') + `\n\n${NAME} es un mercado que te conecta con lavadores independientes. Por favor, retira los objetos de valor y personales antes del lavado.`,
  when: (d) => d.service === 'shop' ? '¿Cuándo quieres llevar el auto al taller? Elige un día y un horario, o déjalo flexible.' : '¿Cuándo te queda bien? Elige un día y un horario de 2 horas, o déjalo flexible. Puedes reservar hasta con una semana de anticipación; para una fecha posterior, te avisamos por correo cuando se abra la reserva.',
  priceOk: (d) => { const where = d.out ? 'En el Área de la Bahía' : `En la zona de ${d.area}`, extra = d.service === 'mobile' && /customer/i.test(d.water || '') ? ', con $10 de descuento por usar tu agua y electricidad' : '', p = es1(priceFor(d)), sz = es1(d.size)
    if (d.service === 'shop') return net(d) ? `${where}, un detallado completo en un taller normalmente cuesta ${SERVICES.shop.market}. Con ${NAME} cuesta ${p} para tu sedán en un taller asociado. Reservamos el taller por ti y te enviamos la hora por mensaje.` : `${where}, un detallado completo en un taller normalmente cuesta ${SERVICES.shop.market}. Nuestro taller asociado cotiza cada ${sz}: te enviaremos el precio exacto por mensaje antes de reservar nada, y puedes decir que no.`
    const who = d.service === 'exterior' ? 'los lavadores a domicilio normalmente cobran $85–125 por un lavado solo exterior' : `los detalladores a domicilio normalmente cobran ${SERVICES.mobile.market}`, svc = ES_SVC[d.service][0]
    return d.out ? `${where}, ${who}. Tu precio estimado con ${NAME} es ${p} por ${svc} para tu ${sz}${extra}. Nuestro equipo te envía por mensaje el precio confirmado y tu lavador antes de reservar nada.` : `${where}, ${who}. Tu precio con ${NAME} es ${p} por ${svc} para tu ${sz}${extra}. Este es tu precio final, sin cargos ocultos.` },
  details: (d) => d.service === 'shop' ? 'Ya casi. ¿Cómo te llamas?' : 'Ya casi. ¿Cómo te llamas y dónde está exactamente el auto? Puedes decirlo todo junto, por ejemplo “Maria Lopez, 250 University Ave, estacionamiento de la oficina, lugar 12”.',
  verified: (d) => `Ya casi terminamos. Enviamos un código de 6 dígitos al ${d.phone} para confirmar que es tu número. Escríbelo aquí.\n\n(Muestra: cualquier código de 6 dígitos excepto 000000.)`,
  confirmed: (d) => d.out ? 'Sin pago por ahora. Envía tu solicitud y nuestro equipo te enviará por mensaje el precio confirmado y tu lavador, normalmente en pocas horas.' : byCard(d) ? 'Último paso. Revisa tu solicitud, agrega una propina si quieres y elige cómo pagar. Tu tarjeta solo se cobra después del lavado. Cancelar antes de que empiece el lavado es gratis.' : 'Sin tarjeta ni pago por ahora. Envía tu solicitud y nuestro equipo te enviará opciones y un precio.',
}
/* S-21.7 (Phase 2): clearly not about a wash */
const OFFTOPIC = /\b(weather|joke|poem|recipe|president|election|football|soccer|basketball|nba|nfl|movie|song|lyrics|bitcoin|crypto|stocks?|homework|essay|capital of|meaning of life|chatgpt|horoscope|lottery|girlfriend advice|write (me )?(a|an|some) (code|story|poem|essay|song))\b/i
const OFF_MSG = 'I can only help with booking a wash. Shall we continue?'
/* M-2.10 (Later): sample date for a saved place with no confirmation date on file */
const PERM_SAMPLE = '2026-06-01'
const permOldOf = (pl) => { const t = new Date((pl && pl.permAt) || PERM_SAMPLE); return (Date.now() - t.getTime()) / 864e5 > 183 ? new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(t) : null }
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/
const stepOf = (k) => STEPS.find((s) => s.key === k)
const parseOf = (st) => st.parse || F[st.key]
const optsOf = (st, d) => st.quick ? st.quick(d) : OPTS[st.key] || []
const isDone = (st, d) => st.done ? st.done(d) : d[st.key] !== undefined
const current = (d) => STEPS.find((s) => (!s.need || s.need(d)) && !isDone(s, d))
const BUBBLE_EDIT = { vehicle: 'car', details: 'name', when: 'day' }
/* the answers a step owns: removing them makes that step the current question again */
const OWN = (st) => st.key === 'when' ? ['day', 'window'] : st.key === 'priceOk' ? ['priceOk', 'lockedAt'] : st.key === 'zip' ? ['zip', 'area', 'out', 'outAck', 'bay'] : st.key === 'phone' ? ['phone', 'sms'] : st.fields || [st.key]
const DRAFT = 'wc2-chat-draft'
const loadDraft = () => { try { const v = JSON.parse(localStorage.getItem(DRAFT)); return v && Date.now() - v.at < 864e5 && v.msgs && v.msgs.some((m) => m.who === 'me') ? v : null } catch { return null } }
const saveDraft = (v) => { try { v ? localStorage.setItem(DRAFT, JSON.stringify(v)) : localStorage.removeItem(DRAFT) } catch { } }

function useVoice(onFinal) {
  const [live, setLive] = useState(false), [text, setText] = useState(''), [sim, setSim] = useState(false), [off, setOff] = useState(false)
  const rec = useRef(null), timer = useRef(null), dog = useRef(null), textRef = useRef('')
  textRef.current = text
  const stop = (send) => { setLive(false); setOff(false); setSim(false); clearInterval(timer.current); clearTimeout(dog.current); const r = rec.current; rec.current = null; try { r && r.abort() } catch { } const t = textRef.current; setText(''); if (send && t.trim()) onFinal(t.trim()) }
  /* demo only: plays a clearly labelled sample answer. Never used automatically. */
  const demo = (sample) => { setOff(false); setSim(true); let i = 0; const w = sample.split(' '); timer.current = setInterval(() => { i++; const t = w.slice(0, i).join(' '); setText(t); textRef.current = t; if (i >= w.length) { clearInterval(timer.current); setTimeout(() => stop(true), 600) } }, 170) }
  const start = () => {
    setLive(true); setText(''); setSim(false); setOff(false)
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return setOff(true)
    try {
      const r = new SR(); rec.current = r; r.lang = 'en-US'; r.interimResults = true; r.continuous = false
      dog.current = setTimeout(() => setOff(true), 3500)
      r.onstart = () => { clearTimeout(dog.current); setOff(false) }
      r.onresult = (e) => setText([...e.results].map((x) => x[0].transcript).join(' '))
      r.onerror = () => { clearTimeout(dog.current); if (rec.current === r) { rec.current = null; setOff(true) } }
      r.onend = () => { if (rec.current === r) stop(true) }
      r.start()
    } catch { setOff(true) }
  }
  useEffect(() => () => { clearInterval(timer.current); clearTimeout(dog.current); try { rec.current && rec.current.abort() } catch { } }, [])
  return { live, text, sim, off, start, stop, demo }
}
export function Chat({ tools, embedded }) {
  const { s, set, toast } = useStore()
  const vp = useViewport()
  /* a signed-in customer's profile already answers these steps: number, car, place and name are filled in and stay editable */
  const base = () => { if (!s.signedIn) return {}; const m = s.me, c = m.cars[0], pl = m.places[0], ar = pl && place(pl.address), o = { phone: m.phone, sms: m.sms, name: m.name, terms: true, verified: true }
    /* A04: special-care answers saved on the car are not asked again */
    if (c) Object.assign(o, { size: c.size, car: c.desc, plate: c.plate || undefined, top: c.top, finish: c.finish }); if (ar && !ar.out) Object.assign(o, ar, { address: pl.address, note: pl.note || undefined })
    if (m.email) o.email = m.email
    /* M-2.10 */
    if (ar && !ar.out && !pilotOnly(s) && permOldOf(pl)) o.permOld = permOldOf(pl)
    Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o }
  syncPrices()
  /* S-23.4: the chat starts in Spanish when the customer's language is Spanish (Settings), or switches on a Spanish message (S-21.2). Phase 2 */
  const p2 = !pilotOnly(s), lang0 = p2 && s.lang === 'es' ? 'es' : null, [lang, setLang] = useState(lang0), langRef = useRef(lang0)
  const askT = (st, dd, again) => langRef.current === 'es' && ES_ASK[st.key] ? ES_ASK[st.key](dd, again) : st.ask(dd)
  const L = (en, sp) => langRef.current === 'es' ? sp : en
  const es = lang === 'es', T = (x) => es ? es1(x) : x, TV = (x) => es ? esV(x) : x, esTag = () => langRef.current === 'es' || undefined
  /* S-26.6: nothing is sent without a connection; the answer stays where it is */
  const off = isOffline(s), [netTry, setNetTry] = useState(false), netStop = () => { if (!off) return false; setNetTry(true); return true }
  useEffect(() => { if (!off) setNetTry(false) }, [off])
  const hello = (d0) => d0.phone ? [{ who: 'bot', text: L(`Welcome back, ${s.me.name.split(' ')[0]}. I'll use the details on your profile. Tap anything to change it.`, `Hola de nuevo, ${s.me.name.split(' ')[0]}. Usaré los datos de tu perfil. Toca cualquier dato para cambiarlo.`), rich: 'got', keys: ['car', 'size', 'plate', 'address', 'phone'] }, { who: 'bot', text: askT(current(d0), d0), rich: current(d0).rich, p2: esTag() }] : [{ who: 'bot', text: askT(STEPS[0], {}), p2: esTag() }]
  const [draft0] = useState(loadDraft)
  const [d, setD] = useState(() => draft0 ? draft0.d : base())
  const [msgs, setMsgs] = useState(() => draft0 ? [...draft0.msgs, { who: 'bot', text: L('Welcome back. Your answers are saved, so let’s pick up where you left off.', 'Hola de nuevo. Tus respuestas están guardadas, así que seguimos donde te quedaste.') + '\n\n' + (current(draft0.d) ? askT(current(draft0.d), draft0.d) : ''), rich: current(draft0.d) && current(draft0.d).rich }] : hello(base()))
  const [back, setBack] = useState(null) /* going back: { key, d0 = the answers before going back, text = the earlier answer } */
  const [typing, setTyping] = useState(false), [draft, setDraft] = useState(''), [sum, setSum] = useState(false), [speak, setSpeak] = useState(false), [doneId, setDoneId] = useState(null)
  const [edit, setEdit] = useState(null), [editVal, setEditVal] = useState(''), [editErr, setEditErr] = useState(''), [heard, setHeard] = useState(null), [resetAsk, setResetAsk] = useState(false)
  const [legal, setLegal] = useState(null), [pushAsk, setPushAsk] = useState(false), [sms, setSms] = useState(false), [keep, setKeep] = useState(true), keepRef = useRef(true), [free, setFree] = useState(false), [mx, setMx] = useState([]), [allSvc, setAllSvc] = useState(false), [formDetails, setFormDetails] = useState(false), [pushSaid, setPushSaid] = useState(null), [prefer, setPrefer] = useState(null), [fv, setFv] = useState({}), [ferr, setFerr] = useState(''), [pday, setPday] = useState('')
  const box = useRef(null), ta = useRef(null), busy = useRef(false)
  /* M-4.6 */
  const bookDays = s.setup.bookDays || 7; if (DAYS.length !== bookDays) DAYS.splice(0, DAYS.length, ...mkDays(bookDays))
  /* TERMS: agree = the time the box was ticked ('' = not ticked); mkt = optional marketing texts; remind = M-4.6 offer; shots = S-16.5 photos per record */
  const [agree, setAgree] = useState(''), [mkt, setMkt] = useState(false), [remind, setRemind] = useState(null), [shots, setShots] = useState({})
  /* offer = M-4.3 / M-4.5 proposed times { kind: 'early' | 'limited', opts }; gift = M-3.12 the id of the team message once the request is handed over */
  const [offer, setOffer] = useState(null), [gift, setGift] = useState(null)
  /* round 5: biz = M-5.11 company field open; deal = S-21.4 "Text me deals" offered; lotAsk = M-3.5 partner lot chip; lang = S-21.2; closed = S-21.7 */
  const [biz, setBiz] = useState(false), [deal, setDeal] = useState(false), [lotAsk, setLotAsk] = useState(false), [closed, setClosed] = useState(false)
  const offN = useRef(0)
  /* M-5.2: a signed-in customer's credit comes off a new card-paid request automatically */
  const creditOf = (dd) => s.signedIn && byCard(dd) && net(dd) !== null ? Math.min(s.me.credit || 0, net(dd)) : 0
  const dueOf = (dd) => net(dd) - creditOf(dd) + (dd.tip || 0)
  const step = doneId || gift || closed ? null : current(d)
  const isForm = step && (step.kind === 'form' || (step.key === 'details' && formDetails)) && !free && !resetAsk
  const phoneForm = false /* the phone number goes in the always-open composer like any other answer */
  /* open the keyboard on the field the step needs; choice steps keep it closed so the options stay visible */
  const stepKey = step ? step.key : ''
  useEffect(() => { if (!step || doneId || !(step.kind === 'data' || step.kind === 'form')) return
    const t = setTimeout(() => { const el = document.querySelector('.dock .formcard input.input') || document.getElementById('composer'); if (el && !document.querySelector('.scrim')) el.focus({ preventScroll: true }) }, 350)
    return () => clearTimeout(t) }, [stepKey, free, doneId])
  /* TERMS: the box is tied to the order and total on screen, so it clears when either changes */
  useEffect(() => { setAgree('') }, [stepKey, priceFor(d), d.tip])
  /* S-21.4: the Phase 2 deals chip belongs to the answer it follows */
  useEffect(() => { setDeal(false) }, [stepKey])
  useEffect(() => { if (doneId || gift) saveDraft(null); else if (msgs.some((m) => m.who === 'me')) saveDraft({ d, msgs: msgs.slice(-60), at: Date.now() }) }, [d, msgs, doneId, gift])
  /* M-3.8 / E-28.3 (Phase 2): a request that has a phone number but is not sent yet is listed for the team; it leaves the list when it is sent */
  useEffect(() => { if (!p2 || !d.phone || s.signedIn && !msgs.some((m) => m.who === 'me')) return; const id = 'h' + d.phone.replace(/\D/g, ''), n = current(d)
    set((p) => { const rest = (p.halfDone || []).filter((h) => h.id !== id), old = (p.halfDone || []).find((h) => h.id === id); return { halfDone: doneId || gift ? rest : [{ ...(old || {}), id, phone: d.phone, name: d.name || '', step: n ? STEPNAME[n.key] : '', at: Date.now() }, ...rest] } }) }, [stepKey, d.phone, doneId, gift])
  const say = (m0) => { const m = langRef.current === 'es' && m0.who === 'bot' && ESD[m0.text] ? { ...m0, text: ESD[m0.text] } : m0; setMsgs((p) => [...p, m]); if (speak && m.text && window.speechSynthesis) { try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance(m.text)) } catch { } } }
  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight }, [msgs, typing, vp.w, heard, isForm])
  useEffect(() => { setFree(false); setFerr(''); setPday(''); const o = back && step && back.key === step.key ? { ...back.d0, ...d } : d; if (step && step.kind === 'form') setFv({ size: o.size || '', car: o.car || '', plate: o.plate || '', name: o.name || '', address: o.address || '', email: o.email || '', note: o.note || '', company: o.company || '', terms: !!o.terms }) }, [step && step.key, d.size, d.car, d.name, d.address])
  /* K59 / M-5.11: the details form opens with what is already known (an email given for the reminder, a company) */
  useEffect(() => { if (formDetails && stepKey === 'details') setFv((p) => ({ ...p, name: p.name || d.name || '', address: p.address || d.address || '', email: p.email || d.email || '', company: p.company || d.company || '', note: p.note || d.note || '' })) }, [formDetails, stepKey])
  useEffect(() => { const el = ta.current; if (!el) return; if (step && step.kind === 'data' && !edit) el.focus({ preventScroll: true }); else if (vp.touch && !free) el.blur() }, [step && step.key, edit])

  const saved = [] /* no in-page saved-details chips: the device keyboard offers its own saved info through autocomplete */
  /* payment: a saved card first when there is one, then a new card or the phone's wallet */
  const saved1 = s.signedIn && s.me.card && s.me.keepCard !== false ? s.me.card : null
  const quick = doneId ? [] : resetAsk ? ['Yes, start over', 'Keep going'] : step && step.key === 'confirmed' && byCard(d) ? [...(saved1 ? ['Pay with ' + saved1, 'Add a different card'] : ['Add a card']), 'Apple Pay or Google Pay'] : step && step.kind !== 'form' && step.kind !== 'pick' && step.kind !== 'multi' && !step.cards ? optsOf(step, d) : []
  const [cardOpen, setCardOpen] = useState(false), [walletOpen, setWalletOpen] = useState(false)
  const choose = (q) => netStop() ? null : /add (a|a different) card/i.test(q) ? setCardOpen(true) : /apple pay|google pay/i.test(q) ? setWalletOpen(true) : submit(q)
  const lastMe = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].who === 'me' && msgs[i].prev) return i; return -1 })()

  const lastText = (k) => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].who === 'me' && msgs[i].k === k) return msgs[i].text; return '' }
  /* go back to an earlier question: its answer is taken out (so it is asked again, shown selected), every later answer is kept */
  const goBack = (key) => {
    if (doneId || gift || busy.current) return
    const all = STEPS.filter((x) => !x.need || x.need(d))
    let dd = { ...d }
    if (back && step && back.key === step.key) OWN(step).forEach((k) => { if (back.d0[k] !== undefined) dd[k] = back.d0[k] })
    const curIdx = step ? all.findIndex((x) => x.key === step.key) : all.length
    const target = key ? stepOf(key) : all.slice(0, curIdx).filter((x) => x.key !== 'confirmed' && isDone(x, dd)).pop()
    if (!target) return say({ who: 'bot', text: L('This is the first question.', 'Esta es la primera pregunta.') })
    const d0 = back ? back.d0 : d
    OWN(target).forEach((k) => delete dd[k]); delete dd.confirmed
    setHeard(null); setResetAsk(false); setEdit(null); setSum(false); setOffer(null)
    const text = lastText(target.key)
    setD(dd); setBack({ key: target.key, d0, text }); setDraft(target.kind === 'data' ? text : '')
    say({ who: 'bot', text: L('Back to this one. Your answer is selected: tap it to keep it, or choose another.', 'Volvemos a esta. Tu respuesta está seleccionada: tócala para dejarla igual, o elige otra.') + '\n\n' + askT(target, dd), rich: target.rich })
  }
  /* return to where the customer was, nothing changed */
  const resume = () => { if (!back) return; const d0 = back.d0; setBack(null); setD(d0); setDraft(''); const n = current(d0); say({ who: 'bot', text: L('Okay, nothing changed.', 'De acuerdo, no cambió nada.') + (n ? '\n\n' + askT(n, d0) : ''), rich: n && n.rich }) }
  const undo = () => goBack()
  const finish = (dd) => {
    const id = 'r' + (1043 + s.requests.filter((r) => r.id > 'r1042').length)
    const quote = dd.service === 'shop' && !dd.out, est = !!dd.out, card = byCard(dd)
    const r = { id, customer: dd.name, phone: dd.phone, service: dd.service, size: dd.size, car: dd.car, plate: dd.plate || '', addon: dd.service === 'exterior' ? ((dd.extras || []).includes('interior') ? ADDONS[0] : (dd.extras || []).includes('windows') ? ADDONS[1] : ADDONS[2]) : undefined, extras: dd.extras, special: special(dd), top: dd.top, finish: dd.finish, lockedAt: dd.lockedAt, pretip: dd.tip || 0, slotSave: Math.max(0, -slot(dd)), window: dd.window, startAt: startOf(dd), access: inside(dd) ? (dd.access === ACCESS[0] ? 'remote' : 'in person') : undefined, valuablesAt: dd.valuablesAt, pin: String(1000 + Math.floor(Math.random() * 9000)), condition: dd.condition, parked: dd.parked || 'Partner shop', address: dd.address || 'Partner shop', note: dd.note || '', when: whenOf(dd), area: dd.area, price: net(dd) !== null && !est ? net(dd) : priceFor(dd), payout: dd.service === 'exterior' ? PAYOUT.exterior[dd.size] + ((dd.extras || []).includes('interior') ? lex('interior').pay : 0) + ((dd.extras || []).includes('windows') ? 10 : 0) + (special(dd) ? 10 : 0) : dd.service === 'mobile' ? PAYOUT.mobile[dd.size] + (special(dd) ? 15 : 0) : 0, status: est ? 'out' : quote ? 'quote' : 'matching', since: Date.now(), washerId: null, mine: true, ago: 'Just now', before: 0, after: 0, log: [['Request received', 'Just now'], ...(card ? [[(dd.pay || 'Card') + ' added, charged after the wash' + (keepRef.current ? ', kept on profile' : ''), 'Just now']] : est ? [['Outside the pilot area: team to confirm price and washer', 'Just now']] : [])] }
    /* TERMS: when and which version was accepted. M-32.3: the dirtier-than-described preference. M-18.4: the special job agreed at booking. M-5.2: credit applied */
    const cr = creditOf(dd)
    Object.assign(r, { termsAt: agree || new Date().toISOString(), termsVer: '0.1' }, dd.service === 'exterior' ? { extraPref: PREF_CODE[dd.extraPref] || 'ask' } : {}, mkt ? { marketingAt: new Date().toISOString() } : {}, waterOff(dd) ? { waterOff: waterOff(dd) } : {},
      heavyAsk(dd) ? { specialAsk: dd.heavyKind } : {}, cr ? { credit: cr, price: net(dd) - cr } : {},
      /* M-5.11 company on the receipt; K59 email for reminders and live updates; S-4.8 night request; M-3.5 permission still to confirm */
      dd.company ? { company: dd.company } : {}, dd.email ? { email: dd.email } : {}, r.status === 'matching' && !special(dd) && nightNow() ? { night: true, dueBy: '8 AM' } : {}, dd.permission ? { permission: dd.permission } : {})
    r.log.push(['Customer Service Terms and Refund Policy accepted (v0.1)', 'Just now'])
    if (r.extraPref) r.log.push(['If dirtier than described: ' + (dd.extraPref || PREFS[1]), 'Just now'])
    if (heavyAsk(dd)) r.log.push([`Special job to price: ${dd.heavyKind}. The team sets the amount and asks the customer first`, 'Just now'])
    if (r.night) r.log.push(['Night request · due 8 AM', 'Just now'])
    if (dd.company) r.log.push(['Business receipt: ' + dd.company, 'Just now'])
    if (dd.permission === PERM_LATER) r.log.push(['Lot permission: customer confirms before the wash', 'Just now'])
    if (cr) r.log.push([`Credit applied: −$${cr}`, 'Just now'])
    /* booking never signs anyone in. A first-time customer's answers become their profile, which opens after they sign in with a texted code */
    /* A04: top and finish are saved with the car whenever they were answered, so they are not asked again */
    const permNow = dd.permission === 'Confirmed by customer' ? { permAt: new Date().toISOString() } : {}
    const car = { desc: dd.car, size: dd.size, plate: dd.plate || '', ...(special(dd) ? { special: true } : {}), ...(dd.top ? { top: dd.top } : {}), ...(dd.finish ? { finish: dd.finish } : {}) }, pl = dd.address ? { label: /work/i.test(dd.parked || '') ? 'Work' : /home/i.test(dd.parked || '') ? 'Home' : 'Other', address: dd.address, note: dd.note || '', ...permNow } : null
    const em = dd.email ? { email: dd.email } : {}
    set((p) => p.signedIn
      ? { requests: [r, ...p.requests], me: { ...p.me, ...em, credit: Math.max(0, (p.me.credit || 0) - cr), marketing: mkt || !!p.me.marketing, cars: p.me.cars.some((c) => c.desc === car.desc) ? p.me.cars.map((c) => c.desc === car.desc ? { ...c, ...car } : c) : [...p.me.cars, car], places: !pl || p.me.places.some((x) => x.address === pl.address) ? p.me.places.map((x) => pl && x.address === pl.address ? { ...x, ...permNow } : x) : [...p.me.places, pl] } }
      : { requests: [r, ...p.requests.map((x) => x.mine ? { ...x, mine: false } : x)], guest: true, signedIn: !!dd.verified, me: { ...p.me, ...em, name: dd.name, phone: dd.phone, sms: !!dd.sms, marketing: mkt, credit: 0, cars: [car], places: pl ? [pl] : [] } })
    setDoneId(id)
    say({ who: 'bot', text: est ? L('Request received. Our team will text you a confirmed price and washer, usually within a few hours. Nothing is charged until you agree.', 'Solicitud recibida. Nuestro equipo te enviará por mensaje el precio confirmado y tu lavador, normalmente en pocas horas. No se cobra nada hasta que aceptes.') : quote ? L('Request received. No card or payment is needed now: our team will message you options and a price. Once you pick one, we book the day and time for you.', 'Solicitud recibida. No se necesita tarjeta ni pago por ahora: nuestro equipo te enviará opciones y un precio. Cuando elijas una, reservamos el día y la hora por ti.') : special(dd) ? L('Request sent! We’re finding the right washer for you. We’ll let you know as soon as one accepts.', '¡Solicitud enviada! Estamos buscando al lavador adecuado para ti. Te avisaremos en cuanto uno acepte.') : (nightNow() ? L('Request sent! It’s late, so we’ll text you your washer by 8 AM.', '¡Solicitud enviada! Ya es tarde, así que te enviaremos por mensaje tu lavador antes de las 8 AM.') : L('Request sent! We’ll match you with a washer within 15 minutes and text you.', '¡Solicitud enviada! Te asignaremos un lavador en 15 minutos y te avisaremos por mensaje.')), rich: 'done', id, quote, p2: esTag() })
  }
  /* after any answer: apply rules, show what was understood, ask only what is still missing */
  const proceed = (dd, pre, got, own = []) => {
    if (back) { const st = stepOf(back.key), changed = OWN(st).filter((k) => dd[k] !== back.d0[k])
      changed.forEach((k) => (DEPS[k] || []).forEach((x) => { if (!own.includes(x)) delete dd[x] })) /* A04: answers that came with this pick are kept */
      const was = priceFor(back.d0), now = priceFor(dd)
      if (changed.length && was && now && was !== now) { delete dd.priceOk; pre = L(`Price updated: ${now} (was ${was}).`, `Precio actualizado: ${es1(now)} (antes ${es1(was)}).`) + '\n\n' + pre }
      setBack(null) }
    Object.keys(dd).forEach((k) => dd[k] === undefined && delete dd[k])
    if (dd.noPerm) { delete dd.noPerm; setLotAsk(true); pre = L('No problem. We can’t wash in a lot without permission, so let’s pick another place: home, a garage, or a spot where you have permission.', 'Sin problema. No podemos lavar en un estacionamiento sin permiso, así que elijamos otro lugar: tu casa, un garaje, o un lugar donde tengas permiso.') + '\n\n' + pre }
    /* M-3.5: the risk of getting permission later is said in writing */
    if (dd.permission === PERM_LATER && d.permission !== PERM_LATER) pre = L('Noted: you’ll confirm permission before the wash. If the property stops the wash we can’t do it and you’ll need a new time.', 'Anotado: confirmarás el permiso antes del lavado. Si la propiedad detiene el lavado no podremos hacerlo y necesitarás otro horario.') + '\n\n' + pre
    if (dd.parked) setLotAsk(false)
    /* M-18.4: the price does not move at booking; the team sets any extra and asks first */
    if (dd.heavy && !d.heavy) pre = (dd.heavy === 'ask' ? L('Okay. Our team will look at it and ask you before anything is added. Your price stays as it is for now.', 'De acuerdo. Nuestro equipo lo revisará y te preguntará antes de agregar algo. Tu precio queda igual por ahora.') : L('Okay, left out. Nothing is added without your yes.', 'De acuerdo, se dejó fuera. No se agrega nada sin tu sí.')) + '\n\n' + pre
    if (dd.lowered) { delete dd.lowered; pre = L(`Moved you to ${dd.window}: your price is now $${net(dd)}.`, `Te cambié a ${dd.window}: tu precio ahora es $${net(dd)}.`) + '\n\n' + pre }
    if (dd.service === 'exterior' && dd.condition === COND[2]) { delete dd.service; delete dd.addon; delete dd.priceOk; if (!dd.out) pre += L('A very muddy car isn’t suitable for a waterless Quick Exterior Wash, so here are the options that fit.', 'Un auto con mucho lodo no es apto para un Lavado exterior rápido sin agua, así que estas son las opciones adecuadas.') + '\n\n' }
    if (dd.day === 'Today' && dd.window && !openToday(dd.window)) { delete dd.window; pre += L('That time is too soon for today: we need at least 3 hours. Pick a later window or another day.', 'Esa hora es muy pronto para hoy: necesitamos al menos 3 horas. Elige un horario más tarde u otro día.') + '\n\n' }
    /* M-4.5: a window with no washer free is never booked; the two nearest times are offered at the day and time step */
    let lim = null
    if (dd.day && dd.window && limited(dd.day, dd.window)) { lim = { day: dd.day, window: dd.window }; delete dd.window; delete dd.priceOk; delete dd.lockedAt }
    setD(dd)
    if (dd.confirmed) return finish(dd)
    if (got.length) say({ who: 'bot', text: L('Here’s what I understood. Tap anything to fix it.', 'Esto es lo que entendí. Toca cualquier dato para corregirlo.'), rich: 'got', keys: got.filter((k) => !(lim && k === 'window')) })
    const n = current(dd)
    if (lim && n.key === 'when') { const opts = nearest(lim.day, lim.window); setOffer({ kind: 'limited', opts }); return say({ who: 'bot', text: pre + limText(lim, opts) }) }
    if (lim) pre += L(`No washer is free ${slotName(lim)} yet, so I haven’t booked that window. I’ll show you the nearest times when we get to the day and time.`, `Todavía no hay un lavador libre ${esV(slotName(lim))}, así que no reservé ese horario. Te mostraré los horarios más cercanos cuando lleguemos al día y la hora.`) + '\n\n'
    say({ who: 'bot', text: pre + askT(n, dd), rich: n.rich, p2: n.key === 'permission' && dd.permOld ? 'later' : esTag() })
  }
  const commit = (text, patch, k) => {
    if (busy.current || doneId || gift || netStop()) return
    busy.current = true; setOffer(null); setMsgs((p) => [...p, { who: 'me', text, k, prev: d }]); setTyping(true)
    setTimeout(() => { setTyping(false); busy.current = false; proceed({ ...d, ...patch }, '', [], Object.keys(patch)) }, 420)
  }
  const submit = (raw) => {
    const t = raw.trim(); if (!t || busy.current || doneId || closed) return
    /* S-26.6: the text stays in the box until the connection is back */
    if (netStop()) return
    setDraft(''); setHeard(null)
    /* S-21.6: a card number is never echoed or stored: the bubble only says it was hidden, and nothing is read out of the text */
    if (CARDNO.test(t)) { setMsgs((p) => [...p, { who: 'me', text: '•••• card number hidden' }]); return say({ who: 'bot', text: 'I’ve hidden that number: it isn’t shown or saved in this chat. Card details are only entered in the secure payment step' + (step && step.key === 'confirmed' ? ': tap “Add a card” below.' : ', at the end of your booking.') }) }
    /* M-3.12: once the gift request is with the team, the chat only takes a contact number */
    if (gift) { const ph = extract(t).phone; setMsgs((p) => [...p, { who: 'me', text: t }]); if (ph) set((p) => ({ messages: p.messages.map((m) => m.id === gift ? { ...m, phone: ph } : m) }))
      return say({ who: 'bot', text: ph ? `Thanks. A team member will message you at ${ph}.` : 'Your gift request is with our team, and a team member will message you. To book a wash for your own car, tap “Book a wash for my own car”.' }) }
    if (/^(undo|go back|back)\.?$/i.test(t) || /^no[, ]+(that'?s |that is )?(wrong|not right)/i.test(t)) return undo()
    if (resetAsk) { setResetAsk(false); if (/yes|start over/i.test(t)) return restart(); return say({ who: 'bot', text: L('Okay, carrying on. ', 'De acuerdo, seguimos. ') + askT(step, d), rich: step.rich }) }
    if (/^(start over|restart|reset)\.?$/i.test(t)) { setResetAsk(true); return say({ who: 'bot', text: L('Start over? Your answers so far will be cleared.', '¿Empezamos de nuevo? Se borrarán tus respuestas hasta ahora.') }) }
    /* S-21.2 (Phase 2): a Spanish message switches the assistant to Spanish */
    if (p2 && langRef.current !== 'es' && SPANISH.test(t)) return spanish(t)
    /* S-21.7 (Phase 2): off-topic twice gets a reminder, the third closes the chat */
    if (p2 && OFFTOPIC.test(t)) return offTopic(t)
    /* S-21.4: no discount or coupon codes; the cheaper window is named */
    if (DEALQ.test(t) && !/^move to/i.test(t)) return lowPrice(t)
    /* K59 / M-4.6: the email for the booking-opens reminder */
    if (step.key === 'when' && remind && remind.ask && EMAIL.test(t)) return remindMe(t, t.match(EMAIL)[0])
    /* M-3.12: a gift wash or someone else's car goes to the team; the normal booking does not continue */
    if (GIFT.test(t)) return giftWash(t)
    /* S-21.8: wants to wash with us: the public page, no pay figures here */
    if (JOIN.test(t)) { setMsgs((p) => [...p, { who: 'me', text: t }]); return say({ who: 'bot', text: 'Good to hear. Washers apply on our public “Be a Washer” page: it explains how it works and has the application form. Your booking stays here if you’d like to carry on.', rich: 'washer' }) }
    /* S-16.5: a damage report is never argued here: photos, an urgent record, the team follows up */
    if (damaged(t)) return reportDamage(t)
    /* M-4.6: a date past the booking window */
    if (step.key === 'when') { if (remind && !d.remind && /remind/i.test(t)) return remindMe(t); const ld = laterDate(t, bookDays); if (ld) return later(t, ld)
      /* M-4.3 / M-4.5: answers to a proposed time, then "earliest" */
      if (offer) { const o = offer.opts.find((x) => slotName(x).toLowerCase() === t.toLowerCase()) || (offer.kind === 'early' && /^(book (this|it)|yes|ok|okay|sure|sounds good|that works)\b/i.test(t) ? offer.opts[0] : null); if (o) return commit(t, o, 'when'); if (/another|other|different/i.test(t)) return pickOther(t); setOffer(null) }
      if (EARLY.test(t)) return soonest(t) }
    /* TERMS: nothing is sent or paid before the box is ticked */
    if (step.key === 'confirmed' && !agree && typeof parseOf(step)(t, d) === 'object') { setMsgs((p) => [...p, { who: 'me', text: t }]); return say({ who: 'bot', text: L('One thing first: please tick the box under your request to agree to the Customer Service Terms and Refund Policy. Then you can continue.', 'Antes, una cosa: marca la casilla debajo de tu solicitud para aceptar los Términos del Servicio al Cliente y la Política de Reembolsos. Luego puedes continuar.') }) }
    const paying = step.kind === 'confirm' && byCard(d) && typeof parseOf(step)(t, d) === 'object'
    busy.current = true; setMsgs((p) => [...p, { who: 'me', text: paying ? t.replace(/^Pay with /, 'Paying with ') : t, k: step.key, prev: d }]); setTyping(true)
    setTimeout(() => {
      setTyping(false); busy.current = false
      const res = parseOf(step)(t, d), extra = extract(t), kbHit = kbFind(s, t), answer = kbHit ? kbHit.a : faq(t), own = step.fields || [step.key]
/* E-30.5 (later): an answer the team published is used first, and counted */
if (kbHit) set((p) => ({ setup: { ...p.setup, kb: (p.setup.kb || []).map((x) => x.id === kbHit.id ? { ...x, used: (x.used || 0) + 1 } : x) } }))
      /* S-21.3: a question with no answer here and no booking detail in it goes to the team; the step does not move */
      if (/\?\s*$/.test(t) && t.split(/\s+/).length > 3 && !answer && !Object.keys(extra).length && !heavyOf(t)) { set((p) => ({ messages: [{ id: 'm' + Date.now(), name: d.name || (s.signedIn ? s.me.name : 'Customer in the booking chat'), topic: 'Question from the booking chat', phone: d.phone || '', ago: 'Just now', open: true, thread: [['them', 'Asked in chat: ' + t]] }, ...p.messages] }))
        return say({ who: 'bot', text: 'I don’t have a sure answer to that, so I’ve passed your question to our team. A team member will reply by message.' + (d.phone ? '' : ' They’ll use the mobile number you give here.') + '\n\nYour booking is where you left it. ' + (typeof res === 'string' ? res : askT(step, d)) }) }
      let dd = { ...d }, pre = '', got = []
      /* M-18.4: heavy pet hair, odor or mold mentioned anywhere in the chat */
      const hv = heavyOf(t), hvNew = !!hv && d.heavyKind === undefined; if (hvNew) dd.heavyKind = hv
      Object.entries(extra).forEach(([k, v]) => { if (dd[k] === undefined && !(k === 'out' && dd.zip !== undefined)) { dd[k] = v; if (LABEL[k] && !own.includes(k)) got.push(k) } })
      if (typeof res === 'object') { if (res.goto) return go(res.goto); dd = { ...dd, ...res }; if (step.key === 'phone') { dd.sms = sms; dd.terms = true } if (step.key === 'details' && dd.name && dd.address) pre = L(`Got it: ${dd.name} · ${dd.address}${dd.note ? ' · ' + dd.note : ''}. Tap your answer if anything is off.`, `Anotado: ${dd.name} · ${dd.address}${dd.note ? ' · ' + dd.note : ''}. Toca tu respuesta si algo no está bien.`) + '\n\n' }
      else if (step.key === 'details' && typeof res === 'string' && /street address/.test(res)) { const nm = (t.split(',')[0] || '').trim(); if (nm.length > 1 && !/\d/.test(nm)) setD((p) => ({ ...p, name: nm })); return say({ who: 'bot', text: L(res, 'Gracias' + (nm.length > 1 && !/\d/.test(nm) ? ', ' + nm.split(' ')[0] : '') + '. ¿Cuál es la dirección?') }) }
      else if (!got.length && !hvNew) { if (answer) pre = answer + '\n\n'; else return say({ who: 'bot', text: res }) }
      if (hvNew && !(current(dd) && current(dd).key === 'heavy')) pre += `Noted: ${hv}. ` + (dd.service === 'shop' ? 'The shop includes it in your quote.' : 'If your wash includes the inside, our team sets any extra and asks you first.') + '\n\n'
      proceed(dd, pre, got)
    }, 420)
  }
  /* M-4.3: "earliest" proposes the first available day and window; nothing is booked until "Book this" */
  const soonest = (text) => { const o = earliest((w) => winOn(s, w)); setDraft(''); setMsgs((p) => [...p, { who: 'me', text }])
    if (!o) return say({ who: 'bot', text: L('I don’t see an open time in the next days. Pick a day below, or stay flexible.', 'No veo un horario libre en los próximos días. Elige un día abajo, o déjalo flexible.') })
    setOffer({ kind: 'early', opts: [o] }); say({ who: 'bot', text: L(`The first available time is ${slotName(o)}` + (net(d, o.window) !== null && !d.out ? `, at $${net(d, o.window)}` : '') + '. Book this, or pick another time?', `El primer horario disponible es ${esV(slotName(o))}` + (net(d, o.window) !== null && !d.out ? `, por $${net(d, o.window)}` : '') + '. ¿Reservo este, o eliges otro?') }) }
  const pickOther = (text) => { setOffer(null); setDraft(''); setMsgs((p) => [...p, { who: 'me', text }]); say({ who: 'bot', text: L('No problem. Pick a day and a time below.', 'Sin problema. Elige un día y una hora abajo.') }) }
  /* M-4.5: a Limited window is not booked; the two nearest available times are offered instead */
  const limText = (o, opts) => L(`No washer is free ${slotName(o)} yet, so I can’t book that window.` + (opts.length ? ` The nearest times I can offer are ${opts.map(slotName).join(' and ')}.` : ' Pick another day or time below.'), `Todavía no hay un lavador libre ${esV(slotName(o))}, así que no puedo reservar ese horario.` + (opts.length ? ` Los horarios más cercanos que puedo ofrecer son ${opts.map((x) => esV(slotName(x))).join(' y ')}.` : ' Elige otro día u hora abajo.'))
  const limitedPick = (day, w) => { if (netStop()) return; const opts = nearest(day, w); setMsgs((p) => [...p, { who: 'me', text: slotName({ day, window: w }) }]); setOffer(opts.length ? { kind: 'limited', opts } : null); say({ who: 'bot', text: limText({ day, window: w }, opts) }) }
  /* M-3.12: handed to the team with the permission risk said plainly; a team message is opened */
  const giftWash = (t) => { const id = 'm' + Date.now(); setDraft(''); setHeard(null); setOffer(null); setResetAsk(false); setBack(null); setMsgs((p) => [...p, { who: 'me', text: t }])
    set((p) => ({ messages: [{ id, name: d.name || (s.signedIn ? s.me.name : 'Customer in the booking chat'), topic: 'Gift wash', phone: d.phone || '', ago: 'Just now', open: true, thread: [['them', 'Asked in chat: ' + t]] }, ...p.messages] }))
    setGift(id)
    say({ who: 'bot', text: 'A wash for someone else’s car is set up by our team, not in this chat. I’ve passed your request on. A team member will message you to set this up.\n\nOne thing to know now: the owner of the car and the owner of the parking spot must both agree to the wash. If either permission isn’t clear, the wash can’t go ahead.' + (d.phone ? '' : '\n\nSo they can reach you, please type your mobile number here.') }) }
  const ownCar = () => { setGift(null); const n = current(d); say({ who: 'bot', text: 'Sure. Your gift request stays with our team.\n\n' + (n ? askT(n, d) : ''), rich: n && n.rich }) }
  /* M-4.6 + K59: bookings open bookDays ahead; a later date gets an email when booking opens (reminders are emails, not texts) */
  const later = (text, label) => { setDraft(''); setRemind({ label }); setMsgs((p) => [...p, { who: 'me', text }])
    say({ who: 'bot', text: `Bookings open ${bookDays} days ahead, so the latest day I can book right now is ${DAYS[DAYS.length - 1]}. I can email you when booking opens for ${label}, or you can pick one of the days below.` }) }
  const remindMe = (text, typed) => { const label = (remind && remind.label) || 'a later date', em = typed || d.email || (s.signedIn && s.me.email) || ''; setDraft(''); setMsgs((p) => [...p, { who: 'me', text }])
    if (!em) { setRemind({ label, ask: true }); return say({ who: 'bot', text: `Sure. What email should we use? We’ll email you when booking opens for ${label}. Type it below.` }) }
    setRemind({ label }); set((p) => ({ me: { ...p.me, bookRemind: { at: new Date().toISOString(), email: em, for: label } } })); setD((p) => ({ ...p, remind: label, email: p.email || em }))
    say({ who: 'bot', text: `Done. We’ll email you at ${em} when booking opens for ${label}. Nothing is booked yet. If a day in the next ${bookDays} days works too, pick it below.` }) }
  /* round 5 helpers */
  const restart = () => { saveDraft(null); setBack(null); setOffer(null); setClosed(false); setDeal(false); setLotAsk(false); setLang(lang0); langRef.current = lang0; offN.current = 0; setD(base()); setMsgs(hello(base())) }
  /* S-21.4 */
  const lowPrice = (t) => { const w = d.service && d.size && d.day && d.window && d.window !== 'Flexible' ? cheaper(d) : null, atPrice = step.key === 'priceOk'
    setMsgs((p) => [...p, { who: 'me', text: t }]); setDeal(true); if (w && atPrice) setD((p) => ({ ...p, askedLower: true }))
    say({ who: 'bot', text: 'We don’t have discount or coupon codes. ' + (w ? `The lowest price for a 2-hour window that day is ${w}: $${net(d, w)}.` + (atPrice ? ' Tap “Move to” below if that time works, or keep your time.' : '') : d.day && d.window ? 'You already have the lowest price for this wash.' : 'Prices are a little lower in the early afternoon; you’ll see the price of each window when you pick a time.') }) }
  const wantDeals = () => { setMkt(true); setDeal(false); setMsgs((p) => [...p, { who: 'me', text: 'Text me deals' }]); say({ who: 'bot', text: 'Done. You’re opted in to deals by text: up to 4 texts a month, reply STOP to opt out. It’s saved when you book.', p2: true }) }
  /* M-3.5 / E-30.8 (Phase 2): the team suggests a partner lot */
  const partnerLot = () => { if (netStop()) return; setLotAsk(false); setMsgs((p) => [...p, { who: 'me', text: 'Suggest a partner lot' }])
    set((p) => ({ messages: [{ id: 'm' + Date.now(), name: d.name || (s.signedIn ? s.me.name : 'Customer in the booking chat'), topic: 'Partner lot request', phone: d.phone || '', ago: 'Just now', open: true, thread: [['them', 'No permission for their lot' + (d.area ? ' in ' + d.area : '') + '. Asked for a partner lot.']] }, ...p.messages] }))
    say({ who: 'bot', text: 'I’ve asked our team to suggest a partner lot near you. A team member will message you. You can also pick another place below.', p2: true }) }
  /* S-21.2 */
  const spanish = (t) => { langRef.current = 'es'; setLang('es'); setMsgs((p) => [...p, { who: 'me', text: t }]); say({ who: 'bot', text: 'Claro, seguimos en español.\n\n' + askT(step, d, true), rich: step.rich, p2: true }) }
  const english = () => { langRef.current = null; setLang(null); setMsgs((p) => [...p, { who: 'me', text: 'Switch to English' }]); say({ who: 'bot', text: 'Sure, back to English.' + (step ? '\n\n' + askT(step, d) : ''), rich: step && step.rich }) }
  /* S-21.7 */
  const offTopic = (t) => { const n = ++offN.current; setMsgs((p) => [...p, { who: 'me', text: t }])
    if (n < 3) return say({ who: 'bot', text: OFF_MSG, p2: true })
    setClosed(true); setOffer(null); setResetAsk(false); say({ who: 'bot', text: 'I’m closing this chat for now.', p2: true }) }
  /* S-16.5: one wide and one close photo, an urgent record for the team, contact by phone or email */
  const reportDamage = (t) => { const id = 'i' + Date.now(), mine = s.signedIn && s.requests.find((r) => r.mine)
    setDraft(''); setHeard(null); setMsgs((p) => [...p, { who: 'me', text: t }])
    set((p) => ({ issues: [{ id, kind: 'Damage report', urgent: true, req: mine ? mine.id : 'booking chat', who: d.name || (s.signedIn ? s.me.name : 'Customer in the booking chat'), phone: d.phone || '', note: `“${t}” Written in the booking chat. Contact the customer by phone or email.`, photos: 0, status: 'Open', ago: 'Just now', notes: [] }, ...(p.issues || [])] }))
    say({ who: 'bot', text: 'I’m sorry to hear that. I’ve opened an urgent record for our team, and a team member will contact you by phone or email.\n\nTo help them, please add two photos of the area: one wide photo that shows where it is on the car, and one close photo.' + (d.phone ? '' : '\n\nSo they can reach you, please leave your mobile number or email here.'), rich: 'damage', id }) }
  const addShot = (id, k) => { if (netStop()) return; const cur = { ...(shots[id] || {}), [k]: true }, n = Object.keys(cur).length; setShots((p) => ({ ...p, [id]: cur }))
    set((p) => ({ issues: (p.issues || []).map((i) => i.id === id ? { ...i, photos: n } : i) }))
    if (n === 2) say({ who: 'bot', text: 'Thank you, both photos are with our team. A team member will contact you by phone or email.' + (doneId ? '' : ' Whenever you’re ready, we can carry on with your booking.') }) }
  const sendForm = () => {
    if (netStop()) return
    if (step.key === 'vehicle') {
      if (!fv.size) return setFerr('Pick the vehicle type.'); if (fv.car.trim().length < 4) return setFerr('Add the make, model and color.'); if (!PLATE_OK(fv.plate)) return setFerr('Add the license plate: 2 to 8 letters and numbers.')
      return commit([fv.size, fv.car.trim(), fv.plate.trim().toUpperCase()].join(', '), { size: fv.size, car: fv.car.trim(), plate: fv.plate.trim().toUpperCase() }, 'vehicle')
    }
    const shop = d.service === 'shop'
    if (fv.name.trim().length < 2) return setFerr('Add your name.'); if (!shop && fv.address.trim().length < 6) return setFerr('Add the street address and city.')
    if (fv.email.trim() && !/^\S+@\S+\.\S+$/.test(fv.email.trim())) return setFerr('That email doesn’t look right.')
    commit([fv.name.trim(), shop ? '' : fv.address.trim()].filter(Boolean).join(', '), { name: fv.name.trim(), address: shop ? d.address : fv.address.trim(), email: fv.email.trim() || undefined, note: fv.note.trim() || undefined, company: (fv.company || '').trim() || undefined, terms: true }, 'details')
  }
  const another = () => {
    /* M-3.10 (Phase 2): same address, day and time; the car is asked first. No discount is shown */
    const keepKeys = ['phone', 'sms', 'verified', 'zip', 'area', 'name', 'address', 'email', 'company', 'note', 'terms', 'parked', 'permission', 'day', 'window'], dd = Object.fromEntries(Object.entries(d).filter(([k]) => keepKeys.includes(k)))
    setD(dd); setDoneId(null); setPrefer(null); setMsgs((p) => [...p, { who: 'me', text: 'Add another car' }]); const n = current(dd); say({ who: 'bot', text: L(`Let’s add another car. Same address, day and time${dd.day ? ': ' + whenOf(dd) : ''}.`, `Agreguemos otro auto. Misma dirección, día y hora${dd.day ? ': ' + esV(whenOf(dd)) : ''}.`) + '\n\n' + askT(n, dd), rich: n.rich, p2: true })
  }
  /* change an earlier answer: keep everything that still holds, re-ask only what depends on it */
  const openEdit = (k) => { if (doneId || gift || !F[k] || (d[k] === undefined && !['email', 'note'].includes(k))) return; setSum(false); setEditErr(''); setEditVal(OPTS[k] ? '' : String(d[k] || '')); setEdit(k) }
  const applyEdit = (k, text) => {
    const res = F[k](text, d)
    if (typeof res !== 'object') return setEditErr(res)
    const before = priceFor(d)
    let dd = { ...d }; (DEPS[k] || []).forEach((x) => delete dd[x]); delete dd.confirmed
    dd = { ...dd, ...res }; Object.keys(dd).forEach((x) => dd[x] === undefined && delete dd[x])
    /* M-4.5 */
    if ((k === 'day' || k === 'window') && limited(dd.day, dd.window)) return setEditErr(`No washer is free ${dd.day}, ${dd.window} yet. Pick another time.`)
    if (dd.service === 'exterior' && dd.condition === COND[2]) { delete dd.service; delete dd.addon; delete dd.priceOk }
    setD(dd); setEdit(null)
    const after = priceFor(dd), val = dd[k] === undefined ? 'removed' : show(k, dd)
    setMsgs((p) => { const q = [...p]; for (let i = q.length - 1; i >= 0; i--) if (q[i].who === 'me' && q[i].k === k) { q[i] = { ...q[i], text: val, edited: true }; break } return q })
    const n = current(dd), same = step && n && n.key === step.key
    say({ who: 'bot', text: L(`Updated. ${LABEL[k]} is now ${val}.` + (before && after && before !== after ? ` Your price is now ${after} (was ${before}).` : ''), `Actualizado. ${es1(LABEL[k])} ahora es ${val === 'removed' ? 'ninguno' : esV(val)}.` + (before && after && before !== after ? ` Tu precio ahora es ${es1(after)} (antes ${es1(before)}).` : '')) + (n && !same ? '\n\n' + askT(n, dd) : ''), rich: n && !same ? n.rich : undefined })
  }
  /* voice: a clear choice is taken at once; anything that is the customer's own data is shown back first */
  const onHeard = (t) => { setDraft((p) => (p.trim() ? p.trim() + ' ' : '') + t); setTimeout(() => { const el = ta.current; if (el) { el.focus(); if (el.tagName === 'TEXTAREA') { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' } } }, 0) }
  const voice = useVoice(onHeard)
  const sample = () => step ? ({ phone: '650 555 0123', zip: 'Palo Alto', vehicle: 'SUV, white Tesla Model Y, 8ABC123', details: 'My name is Jane Doe, 250 University Ave, Palo Alto', service: 'Quick Exterior Wash', when: 'Tomorrow morning' })[step.key] || optsOf(step, d)[0] || 'Yes' : ''
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape' && voice.live) voice.stop(false)
      if (edit || sum) return
      const typingNow = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')
      if (e.key === '/' && !typingNow) { e.preventDefault(); ta.current && ta.current.focus() }
      const opts = step && step.kind === 'choice' ? optsOf(step, d) : []
      if (!vp.touch && /^[1-9]$/.test(e.key) && !draft && (!typingNow || document.activeElement === ta.current) && opts[Number(e.key) - 1] && !e.metaKey && !e.ctrlKey) { e.preventDefault(); submit(opts[Number(e.key) - 1]) }
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })

  const active = STEPS.filter((x) => !x.need || x.need(d)), total = active.length, at = active.filter((x) => isDone(x, d)).length
  const prevAns = back && step && back.key === step.key ? back.text : ''
  const prevOwn = !!prevAns && step && step.kind === 'choice' && !step.cards && !quick.includes(prevAns)
  const prevDay = back && step && step.key === 'when' ? back.d0.day : undefined
  const prevVal = back && step && back.key === step.key ? back.d0[step.key] : undefined
  const canBack = !doneId && !gift && active.some((x, i) => x.key !== 'confirmed' && isDone(x, d) && (!step || i < active.findIndex((y) => y.key === step.key)))
  const price = priceFor(d)
  const rows = [['phone', d.phone], ['zip', d.area ? (d.zip === d.area ? d.area : `${d.zip} · ${d.area}`) : d.zip], ['size', d.size], ['car', d.car], ['plate', d.plate], ['condition', d.condition], ['top', d.top], ['finish', d.finish], ['service', d.service && SERVICES[d.service].name], ['extras', d.extras && exNames(d)], ['extraPref', d.service === 'exterior' && d.extraPref], ['water', d.water && d.water + (waterOff(d) ? ' · −$10' : '')], ['heavy', d.heavyKind && d.heavy && inside(d) && (d.heavy === 'ask' ? d.heavyKind + ' · our team asks you first' : 'Left out')], ['parked', d.parked], ['permission', d.permission], ['access', d.access], ['day', d.day], ['window', d.window], ['name', d.name], ['address', d.address], ['email', d.email], ['company', d.company], ['note', d.note]]
  const Summary = () => <div className="stack">
    <BrandSteps total={total} at={at} done={!!doneId} />
    {!rows.some(([, v]) => v) && <p className="muted small">{T('Nothing yet. Your answers show up here as you go, and you can change any of them.')}</p>}
    {rows.some(([, v]) => v) && <div className="card sumrows">{rows.filter(([k, v]) => v).map(([k, v]) => v && !doneId
      ? <button key={k} className="sumrow" onClick={() => openEdit(k)} aria-label={`Change ${LABEL[k]}: ${v}`}><span className="muted">{T(LABEL[k])}</span><span>{TV(v)}</span><Pencil size={14} className="muted" /></button>
      : <div key={k} className="sumrow"><span className="muted">{T(LABEL[k])}</span><span>{TV(v) || '–'}</span><span /></div>)}</div>}
    {price && <div className="card tint-mint row between"><span className="h3">{T(net(d) !== null && !d.out ? 'Your price' : 'Estimate')}</span><span className="big">{T(price)}</span></div>}
    {creditOf(d) > 0 && <p className="small">{es ? `Tu crédito de $${creditOf(d)} se aplica automáticamente: pagas $${net(d) - creditOf(d)}.` : `Your $${creditOf(d)} credit comes off automatically: you pay $${net(d) - creditOf(d)}.`}</p>}
    {d.service === 'shop' ? <p className="muted small">{T('No card or payment in this chat. Our team will message you options and a price.')}</p>
      : <p className="muted small row top" style={{ '--g': '8px' }}><Lock size={16} style={{ flex: 'none', marginTop: 2 }} />{T('Your card is only charged after the wash. Free to cancel before the wash starts.')}</p>}
  </div>
  /* TERMS: unchecked and required; Privacy Policy and the optional marketing texts stay separate (Customer Service Terms draft v0.1, "Checkout acceptance wording") */
  const dueTxt = byCard(d) && net(d) !== null ? '$' + dueOf(d) : ''
  const consent = <div className="stack consent" style={{ '--g': '8px' }}>
    <label className="ck"><input id="f-terms" type="checkbox" checked={!!agree} onChange={(e) => setAgree(e.target.checked ? new Date().toISOString() : '')} />{es ? <span lang="es">Acepto los <a href="#terms">Términos del Servicio al Cliente y la Política de Reembolsos</a> y confirmo los detalles de mi pedido{dueTxt ? <> y el total de <b>{dueTxt}</b></> : ''}.</span> : <span>I agree to the <a href="#terms">Customer Service Terms and Refund Policy</a> and confirm my order details{dueTxt ? <> and total of <b>{dueTxt}</b></> : ''}.</span>}</label>
    {!(s.signedIn && s.me.marketing) && <label className="ck"><input id="f-mkt" type="checkbox" checked={mkt} onChange={(e) => setMkt(e.target.checked)} /><span>{es ? `Opcional: envíenme ofertas de ${NAME} por mensaje. Hasta 4 mensajes al mes. Pueden aplicar tarifas de mensajes y datos. Responde STOP para cancelar.` : `Optional: text me ${NAME} deals and offers. Up to 4 texts a month. Message and data rates may apply. Reply STOP to opt out.`}</span></label>}
    {es ? <span className="muted xs" lang="es">Lee nuestra <a className="lnk" href="#privacy">Política de Privacidad</a>. Borrador de términos, versión 0.1.</span> : <span className="muted xs">Read our <a className="lnk" href="#privacy">Privacy Policy</a>. Terms draft, version 0.1.</span>}
  </div>
  const svcPrice = (k) => { const b = baseOf(k, d, '8–10 AM'); return b === null ? T('Quote') : '$' + b }
  const rich = (m) => m.rich === 'services' ? <div className="wide stack" style={{ '--g': '8px' }}>{Object.entries(SERVICES).filter(([k]) => allSvc || !(step && step.key === 'service') || fitsFor(d).includes(k)).sort(([a], [b]) => fitsFor(d).indexOf(a) - fitsFor(d).indexOf(b)).map(([k, v], i) => { const rec = k === recFor(d), on = step && step.key === 'service', mine = on && back && back.key === 'service' && back.d0.service === k; return <button key={k} className={'opt' + (rec ? ' rec' : '') + (mine ? ' mine' : '')} aria-pressed={mine || undefined} disabled={!on} onClick={() => submit(v.name)}>
      <span className="h3">{on && !vp.touch && <kbd>{i + 1}</kbd>}{T(v.name)} {mine ? <span className="badge" style={{ marginLeft: 6 }}>{T('Your answer')}</span> : rec && <span className="badge mint" style={{ marginLeft: 6 }}>{T('Recommended')}</span>}</span><span className="big" style={{ fontSize: '1.3rem', gridRow: 'span 2', alignSelf: 'center' }}>{svcPrice(k)}</span>
      <span className="muted small">{special(d) && k !== 'shop' ? <b>{T('Special care')} · </b> : null}{es ? `${ES_SVC[k][1]} ${ES_SVC[k][2]}. Normalmente ${usually(s, k, v)} ${d.area ? 'en la zona de ' + d.area : 'cerca de ti'}.` : `${v.blurb} ${v.time}. Usually ${usually(s, k, v)} around ${d.area || 'you'}.`}</span></button> })}
      {step && step.key === 'service' && <span className="muted xs">{T('Prices shown for a morning slot; they change with the time you pick and are locked when you book.')}</span>}
      {step && step.key === 'service' && !allSvc && <button className="lnk small" style={{ alignSelf: 'start' }} onClick={() => setAllSvc(true)}>{T('Compare with detailing →')}</button>}</div>
    : m.rich === 'review' ? (step && step.key === 'confirmed' ? <div className="wide stack" style={{ '--g': '10px' }}><div className="card stack review" style={{ '--g': '6px' }}><div className="row between"><span className="eyebrow">{T('Check your request')}</span><button className="btn sm line" onClick={() => setSum(true)}><Pencil size={14} />{T('Edit')}</button></div>
      {[['Car', [T(d.size), d.car, d.plate].filter(Boolean).join(' · ') + (special(d) ? ' · ' + T('Special care') : '')], ['Wash', d.service && T(SERVICES[d.service].name) + ((d.extras || []).length ? ' + ' + TV(exNames(d)).toLowerCase() : '')], ['When', TV(whenOf(d))], ['Where', d.address ? d.address + (d.note ? ' · ' + d.note : '') : d.service === 'shop' ? T('Partner shop') : ''], ['If dirtier', d.service === 'exterior' && T(d.extraPref)], ['Permission', d.permission === PERM_LATER && T('You’ll confirm before the wash')], ['Receipt for', d.company]].filter(([, v]) => v).map(([l, v]) => <div key={l} className="row between small top"><span className="muted">{T(l)}</span><span style={{ textAlign: 'right' }}>{v}</span></div>)}
      {waterOff(d) > 0 && <div className="row between small"><span className="muted">{T('Your water and power')}</span><span>−${waterOff(d)}</span></div>}
      {heavyAsk(d) && <div className="row between small top"><span className="muted">{T('Special job')}: {es ? ES_HEAVY[d.heavyKind] || d.heavyKind : d.heavyKind}</span><span style={{ textAlign: 'right' }}>{T('Our team asks you first')}</span></div>}
      {price && byCard(d) && (d.tip > 0 || creditOf(d) > 0) && net(d) !== null && <><div className="row between small"><span className="muted">{NAME}</span><span>${net(d)}</span></div>
        {creditOf(d) > 0 && <div className="row between small"><span className="muted">{T('Credit, applied automatically')}</span><span>−${creditOf(d)}</span></div>}
        {d.tip > 0 && <div className="row between small"><span className="muted">{T('Tip, 100% to your washer')}</span><span>${d.tip}</span></div>}</>}
      {price && <div className="row between pricerow"><b>{net(d) !== null && !d.out ? <>{T('Total')} <Lock size={13} /></> : T('Estimate')}</b><span className="big" style={{ fontSize: '1.6rem' }}>{byCard(d) && net(d) !== null ? '$' + dueOf(d) : T(price)}</span></div>}</div>
      {byCard(d) && <div className="stack" style={{ '--g': '6px' }}><span className="eyebrow">{T('Add a tip (optional)')}</span><div className="tray-chips wrap2">{[0, 5, 10, 15].map((t) => <button key={t} className={'chip' + ((d.tip || 0) === t ? ' on' : '')} aria-pressed={(d.tip || 0) === t} aria-label={t ? `Tip $${t}` : 'No tip'} onClick={() => setD((p) => ({ ...p, tip: t }))}>{t ? '$' + t : T('No tip')}</button>)}</div><span className="muted xs">{T('100% goes to your washer. Charged with the wash, after it’s done. We won’t ask again after the wash; you can add more if you like.')}</span></div>}{consent}</div> : null)
    : m.rich === 'price' ? (step && step.key === 'priceOk' ? <div className="wide card tint-mint stack pricecard" style={{ '--g': '4px' }}><div className="row between"><span className="eyebrow">{T(net(d) !== null && !d.out ? 'Your price' : 'Estimate')}</span><span className="big" style={{ fontSize: '2.2rem' }}>{T(price)}</span></div>
      {d.service && baseOf(d.service, d) !== null && <div className="row between small"><span className="muted">{T(SERVICES[d.service].name)} ({T(d.size)}){special(d) && d.service !== 'shop' ? ' · ' + T('Special care') : ''}{d.window ? ' · ' + T(d.window) : ''}</span><span>${baseOf(d.service, d)}</span></div>}
      {EXTRAS.filter(([k]) => (d.extras || []).includes(k)).map((x) => <div key={x[0]} className="row between small"><span className="muted">+ {T(x[1])}</span><span>+${x[3]}</span></div>)}
      {d.service === 'mobile' && /customer/i.test(d.water || '') && <div className="row between small"><span className="muted">{T('Your water and power')}</span><span>−$10</span></div>}
      {heavyAsk(d) && <div className="row between small top"><span className="muted">{T('Special job')}: {es ? ES_HEAVY[d.heavyKind] || d.heavyKind : d.heavyKind}</span><span style={{ textAlign: 'right' }}>{T('Our team asks you first')}</span></div>}
      {(d.extras || []).length > 0 && <b className="small">{T('A great price for inside and outside cleaning!')}</b>}
      {!d.out && net(d) !== null && <span className="small row" style={{ '--g': '6px' }}><Lock size={14} />{T('Locked when you book. No hidden fees.')}</span>}</div> : null)
    : m.rich === 'got' ? <div className="wide row wrap" style={{ '--g': '8px' }}>{m.keys.filter((k) => d[k] !== undefined).map((k) => <button key={k} className="chip" disabled={!!doneId} onClick={() => openEdit(k)}><span className="muted">{T(LABEL[k])}</span>{TV(show(k, d))}<Pencil size={13} className="muted" /></button>)}</div>
    : m.rich === 'damage' ? <div className="wide stack" style={{ '--g': '6px' }}><div className="tray-chips wrap2" role="group" aria-label="Photos of the damage">{[['wide', 'wide photo'], ['close', 'close photo']].map(([k, l]) => { const on = !!(shots[m.id] || {})[k]; return <button key={k} className={'chip' + (on ? ' on' : '')} disabled={on} onClick={() => addShot(m.id, k)}>{on ? <Check size={15} /> : <Camera size={15} />}{on ? l.replace(/^\w/, (c) => c.toUpperCase()) + ' added' : 'Add a ' + l}</button> })}</div><span className="muted xs">Sample: on a phone this opens the camera.</span></div>
    : m.rich === 'washer' ? <div className="wide"><button className="btn sm line" onClick={() => go('be-a-washer')}>Open “Be a Washer” →</button></div>
    : m.rich === 'done' ? <div className="wide stack" style={{ '--g': '8px' }}>
      {s.signedIn && !m.quote && m.id === doneId && <><div className="b bot">{es ? 'Marco lavó tu auto la última vez y le diste ★★★★★. ¿Se lo ofrecemos primero a Marco?' : 'Marco washed your car last time and you rated him ★★★★★. Offer it to Marco first?'}</div>
        {prefer === null ? <div className="tray-chips wrap2"><button className="chip" onClick={() => { setPrefer(true); set((p) => ({ requests: p.requests.map((r) => r.id === m.id ? { ...r, prefer: 'w1' } : r) })); say({ who: 'me', text: 'Yes, Marco first' }) }}>{T('Yes, Marco first')}</button><button className="chip" onClick={() => { setPrefer(false); say({ who: 'me', text: 'Anyone is fine' }) }}>{T('Anyone is fine')}</button></div> : null}</>}
      {!s.me.push && <Phase2><div className="b bot">{T('Can we also send you notifications about your wash?')}</div>
        {pushSaid === null ? <div className="tray-chips wrap2"><button className="chip" onClick={async () => { await askPush(); set((p) => ({ me: { ...p.me, push: true } })); setPushSaid(true); say({ who: 'me', text: 'Yes' }) }}>{T('Yes')}</button><button className="chip" onClick={() => { setPushSaid(false); say({ who: 'me', text: 'Not now' }) }}>{T('Not now')}</button></div> : null}</Phase2>}
      {m.id === doneId && !m.quote && <Phase2 block><button className="chip" style={{ justifySelf: 'start' }} onClick={another}>{T('Add another car')}</button></Phase2>}
      <a className="lnk small" href={'#' + (m.quote ? 'quote-' : 'wash-') + m.id}>{T('Track this wash →')}</a></div> : null

  const eopts = edit && OPTS[edit] ? OPTS[edit] : []
  const grid = quick.length > 3 && quick.every((q) => q.length <= 14)
  const trayLabel = resetAsk ? 'Confirm' : !step ? null : step.kind === 'data' ? (saved.length ? 'Your saved details' : null) : step.cards ? null : step.kind === 'confirm' ? (byCard(d) ? 'Payment' : 'Ready?') : 'Choose one'
  /* one composer, always open at the bottom: type an answer or a question, or tap the mic; speech lands here as text and is sent only when the customer taps send */
  const dataStep = step && step.kind === 'data'
  const composer = <>{off && netTry && <div className="netnote" id="chat-net" role="status"><WifiOff size={16} aria-hidden="true" /><span>{es ? 'Sin conexión, así que esto no se envió. Lo que escribiste está guardado; inténtalo de nuevo cuando vuelva la conexión.' : NET_MSG}</span></div>}<form className="composer" autoComplete="on" onSubmit={(e) => { e.preventDefault(); submit(draft) }}>
    {dataStep
      ? <input id="composer" key={step.key} ref={ta} className="cin" value={draft} {...INPUT[step.key]} placeholder={T((INPUT[step.key] || {}).placeholder)} enterKeyHint="send" aria-label={LABEL[step.key]} onChange={(e) => setDraft(e.target.value)} />
      : <textarea id="composer" ref={ta} rows={1} value={draft} disabled={!!doneId || closed} enterKeyHint="send" aria-label="Your answer" autoComplete="off"
        placeholder={T(closed ? 'Chat closed' : doneId ? 'Request sent' : gift ? 'Sent to the team' : isForm ? 'Or just type it here' : 'Type an answer or a question')}
        onChange={(e) => { setDraft(e.target.value); e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px' }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(draft) } }} />}
    <button type="button" className="btn icon mic" aria-label="Speak instead of typing" disabled={!!doneId || closed} onClick={() => voice.start()}><Mic size={20} /></button>
    <button className="btn icon send" aria-label="Send" disabled={!draft.trim()}><ArrowUp size={20} /></button>
  </form></>
  /* fills the address from the phone's location. Sample: the nearest pilot address stands in for the street address a maps service would return */
  const [locBusy, setLocBusy] = useState(false)
  const useLocation = () => { if (!navigator.geolocation) return setFerr('Location isn’t available here. Type the address instead.')
    setLocBusy(true); navigator.geolocation.getCurrentPosition((pos) => { setLocBusy(false); const { latitude: la, longitude: lo } = pos.coords
      const rc = Math.hypot(la - 37.4852, lo + 122.2364) < Math.hypot(la - 37.4419, lo + 122.143), addr = rc ? '2600 Broadway, Redwood City' : '250 University Ave, Palo Alto'
      setFv((p) => ({ ...p, address: addr })); setFerr(''); toast('Sample: the live site finds your street address from your location. Check it before you continue.') },
    () => { setLocBusy(false); setFerr('We couldn’t get your location. Type the address instead.') }, { enableHighAccuracy: true, timeout: 8000 }) }
  const field = (k, label, extra = {}) => <label className="field" key={k}><span>{T(label)}</span><input id={'f-' + k} className="input" value={fv[k] || ''} onChange={(e) => { setFv((p) => ({ ...p, [k]: e.target.value })); setFerr('') }} {...INPUT[k]} placeholder={T((INPUT[k] || {}).placeholder)} enterKeyHint="next" {...extra} /></label>
  return <div className={'chat' + (embedded ? ' emb' : ' withnav')}>
    <header className="topbar" style={{ position: 'static' }}><div>
      {!embedded && <><button type="button" className="btn icon" aria-label={canBack ? 'Previous question' : 'Back to home'} style={{ marginLeft: -8 }} onClick={() => canBack ? goBack() : go('home')}><ArrowLeft size={20} /></button><a href="#home" aria-label="WashCarts home" className="chatlogo"><Logo word={false} /></a></>}
      <div className="grow"><b style={{ display: 'block', lineHeight: 1.1, whiteSpace: 'nowrap' }}>{T('Book a wash')}</b>{!vp.phone && <span className="muted xs" style={{ whiteSpace: 'nowrap' }}>AI assistant · sample</span>}</div>
      {<button className="btn icon" aria-pressed={speak} aria-label={speak ? 'Stop reading replies aloud' : 'Read replies aloud'} onClick={() => { setSpeak(!speak); toast(speak ? 'Replies are silent' : 'Replies are read aloud') }}>{speak ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>}
      {at > 0 && !doneId && !gift && <button className="btn icon" aria-label="Start over" onClick={() => submit('start over')}><RotateCcw size={18} /></button>}
      {at > 0 && !doneId && !vp.phone && <button className="btn sm ghost sum-btn" aria-label="My request: what you answered so far" onClick={() => setSum(true)}>{T(price || 'My request')}</button>}
      {!embedded && <span className="row" style={{ '--g': '4px' }}>{tools}</span>}
    </div><div className="steprow"><BrandSteps total={total} at={at} done={!!doneId} className="top" onPick={doneId ? undefined : (i) => { const doneSteps = active.filter((x) => isDone(x, d) && x.key !== 'confirmed'); if (doneSteps[i]) goBack(doneSteps[i].key) }} /></div></header>
    {/* M-23.6 (Phase 2): each step change is announced */}
    {p2 && <div id="step-live" className="sr" role="status" aria-live="polite">{step ? `Step ${active.findIndex((x) => x.key === step.key) + 1} of ${total}: ${STEPNAME[step.key] || step.key}` : doneId ? 'Request sent' : closed ? 'Chat closed' : ''}</div>}
    <div className="chat-body">
      <div className="chat-col">
        <div className="msgs" ref={box} aria-live="polite"><div className="msgs-in">
          {msgs.map((m, i) => { const ek = m.who === 'me' && m.k ? (BUBBLE_EDIT[m.k] || m.k) : null; return <FragMsg key={i} m={m} tr={TV} rich={rich} canEdit={!doneId && !gift && ek && F[ek] && d[ek] !== undefined} onEdit={() => openEdit(ek)} touch={vp.touch} tag={m.p2 && p2 ? <P2Tag later={m.p2 === 'later'} /> : null} /> })}
          {typing && <div className="typing" aria-label="Assistant is typing"><i /><i /><i /></div>}
        </div></div>
        <div className="dock"><div className="dock-in">
          {back && !doneId && !typing && <button className="undo resume" onClick={resume}><Undo2 size={14} style={{ transform: 'scaleX(-1)' }} />{T('Back to where you were')}</button>}
          {heard ? <div className="listen" role="status"><span className="grow"><span className="eyebrow" style={{ display: 'block' }}>I heard</span>{heard}</span>
              <button className="btn sm ghost" onClick={() => { setHeard(null); voice.start() }}>Again</button><button className="btn sm ghost" onClick={() => { setDraft(heard); setHeard(null); setFree(true); setTimeout(() => ta.current && ta.current.focus(), 0) }}>Edit</button><button className="btn sm" onClick={() => { if (phoneForm && extract(heard).phone) { setDraft(extract(heard).phone); setHeard(null) } else submit(heard) }}>{phoneForm ? 'Use this' : 'Send'}</button></div>
            : voice.live && voice.off
            ? <div className="listen" role="status"><span className="grow"><b style={{ display: 'block' }}>Voice isn’t available here.</b><span className="muted xs">Type your answer, or play a sample to see how voice works.</span></span>
              <button className="btn sm ghost" onClick={() => voice.demo(sample())}>Play a sample</button><button className="btn sm" onClick={() => voice.stop(false)}>Close</button></div>
            : voice.live
            ? <div className="listen" role="status"><span className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></span><span className="grow">{voice.sim && <span className="eyebrow" style={{ display: 'block' }}>Sample answer</span>}{voice.text || 'Listening…'}</span>
              <button className="btn sm ghost" onClick={() => voice.stop(false)}>Cancel</button><button className="btn sm" aria-label="Stop and put the words in the box" onClick={() => voice.stop(true)}><Check size={16} />Done</button></div>
            : isForm
            ? <><form className="formcard" autoComplete="on" onSubmit={(e) => { e.preventDefault(); sendForm() }}>
              {step.key === 'vehicle' ? <>
                {s.signedIn && s.me.cars.length > 0 && <div className="tray"><span className="eyebrow">{T('Your saved cars')}</span><div className="tray-chips wrap2">{s.me.cars.map((c) => <button type="button" key={c.desc} className="chip" onClick={() => PLATE_OK(c.plate) ? commit([c.size, c.desc, c.plate].join(', '), { size: c.size, car: c.desc, plate: c.plate, ...(c.top ? { top: c.top } : {}), ...(c.finish ? { finish: c.finish } : {}) } /* A04: saved special-care answers are not asked again */, 'vehicle') : (setFv((p) => ({ ...p, size: c.size, car: c.desc, plate: '' })), setFerr('Add the license plate for this car.'))}>{T('Use ' + c.desc)}</button>)}</div></div>}
                <div className="tray"><span className="eyebrow">{T('Vehicle type')}</span><div className="tray-chips wrap2" role="radiogroup">{SIZES.map((z) => <button type="button" key={z} role="radio" aria-checked={fv.size === z} className={'chip' + (fv.size === z ? ' on' : '')} onClick={() => { setFv((p) => ({ ...p, size: z })); setFerr('') }}>{T(z)}</button>)}</div></div>
                <div className="fgrid">{field('car', 'Make, model and color')}{field('plate', 'License plate', { enterKeyHint: 'done' })}</div></>
              : <>
                <div className="fgrid">{field('name', 'Name')}{d.service !== 'shop' && field('address', 'Address')}{field('email', 'Email')}{d.service !== 'shop' && field('note', 'Access note', { enterKeyHint: 'done' })}{(biz || fv.company) && field('company', 'Company name for the receipt')}</div>
                {/* M-5.11 */}
                {!(biz || fv.company) && <button type="button" className="lnk small" style={{ alignSelf: 'flex-start' }} onClick={() => setBiz(true)}>{T('Need a business receipt?')}</button>}
                {d.service !== 'shop' && <button type="button" className="btn sm ghost locbtn" onClick={useLocation}><MapPin size={16} />{T(locBusy ? 'Finding you…' : 'Use my current location')}</button>}</>}
              {ferr && <span className="err" role="alert">{T(ferr)}</span>}
              <button className="btn block">{T('Continue')}</button>
            </form>{composer}</>
            : <>
              {/* S-21.7 */}
              {closed && <div className="tray" role="group" aria-label="Chat closed"><span className="eyebrow">Chat closed</span><div className="tray-chips wrap2"><button className="chip" onClick={restart}>Start over</button><button className="chip" onClick={() => go('help')}>Contact the team</button></div></div>}
              {/* S-21.2 / M-3.5 / S-21.4: Phase 2 chips */}
              {!closed && !doneId && (lang === 'es' || (lotAsk && step && step.key === 'parked') || (deal && !mkt && !(s.signedIn && s.me.marketing))) && <Phase2 block><div className="tray-chips wrap2 p2chips">
                {lang === 'es' && <button className="chip" onClick={english}>Switch to English</button>}
                {lotAsk && step && step.key === 'parked' && <button className="chip" onClick={partnerLot}>Suggest a partner lot</button>}
                {deal && !mkt && !(s.signedIn && s.me.marketing) && <button className="chip" onClick={wantDeals}>Text me deals</button>}</div></Phase2>}
              {gift && <div className="tray"><span className="eyebrow">With the team</span><button className="btn sm line" style={{ alignSelf: 'flex-start' }} onClick={ownCar}>Book a wash for my own car</button></div>}
              {/* M-4.3 / M-4.5: a proposed time replaces the picker until the customer answers */}
              {step && step.kind === 'pick' && offer && <div className="tray"><span className="eyebrow">{offer.kind === 'early' ? T('Earliest available') + ' · ' + TV(slotName(offer.opts[0])) : T('Nearest available')}</span>
                <div className="tray-list">{offer.kind === 'early' ? <button className="chip on" onClick={() => commit(slotName(offer.opts[0]), offer.opts[0], 'when')}><span className="grow">{T('Book this')}</span>{net(d, offer.opts[0].window) !== null && !d.out && <b>${net(d, offer.opts[0].window)}</b>}</button>
                  : offer.opts.map((o) => <button key={slotName(o)} className="chip" onClick={() => commit(slotName(o), o, 'when')}><span className="grow">{TV(slotName(o))}</span>{net(d, o.window) !== null && !d.out && <b>${net(d, o.window)}</b>}</button>)}
                  <button className="chip" onClick={() => pickOther('Pick another time')}><span className="grow">{T('Pick another time')}</span></button></div></div>}
              {step && step.kind === 'pick' && !offer && <div className="tray">
                <span className="eyebrow">{T('Day')}</span>
                <div className="tray-grid" role="radiogroup" aria-label="Day"><button className="chip" onClick={() => soonest('Earliest available')}>{T('Earliest available')}</button>{DAYS.map((x) => <button key={x} role="radio" aria-checked={(pday || d.day || prevDay) === x} className={'chip' + ((pday || d.day || prevDay) === x ? ' on' : '')} onClick={() => setPday(x)}>{T(x)}</button>)}<button className="chip" onClick={() => later('A later date', 'a later date')}>{T('A later date')}</button></div>
                {remind && !d.remind && <button className="btn sm line" style={{ alignSelf: 'flex-start' }} onClick={() => remindMe('Remind me when booking opens')}><BellRing size={16} />Remind me when booking opens</button>}
                {d.remind && <span className="small row" style={{ '--g': '6px' }}><Check size={15} />Reminder set: we’ll email you when booking opens for {d.remind}.</span>}
                {(pday || d.day || prevDay) && <><span className="eyebrow" style={{ marginTop: 6 }}>{T('Time')}</span>
                  <div className="tray-grid" aria-label="Time">{WINDOWS.filter((w) => winOn(s, w) && ((pday || d.day || prevDay) !== 'Today' || openToday(w))).map((w) => { const lim = limited(pday || d.day || prevDay, w) /* M-4.5 */; return <button key={w} className={'chip' + (SUB[w] || lim ? ' two' : '') + (lim ? ' limited' : '') + (back && back.key === 'when' && (pday || prevDay) === back.d0.day && w === back.d0.window ? ' on' : '')} aria-label={lim ? `${w}: limited, no washer free yet` : undefined} onClick={() => lim ? limitedPick(pday || d.day || prevDay, w) : commit(`${pday || d.day || prevDay}, ${w === 'Flexible' ? 'any time' : w}`, { day: pday || d.day || prevDay, window: w }, 'when')}><span className="grow">{T(w)}{lim ? <small>{T('No washer free yet')}</small> : SUB[w] && <small>{T(SUB[w])}</small>}</span>{lim ? <span className="badge warn">{T('Limited')}</span> : net(d, w) !== null && !d.out && <span className="wprice"><b>${net(d, w)}</b>{slot(d, w) < 0 && <small className="save">{es ? 'Ahorra' : 'Save'} ${-slot(d, w)}</small>}</span>}</button> })}</div></>}
              </div>}
              {step && step.kind === 'multi' && <div className="tray"><span className="eyebrow">{T('Pick any')}</span><div className="tray-list">{EXTRAS.map(([k, n, sub, amt]) => { const on = mx.includes(k); return <button key={k} className={'chip two' + (on ? ' on' : '')} role="checkbox" aria-checked={on} onClick={() => setMx((p) => on ? p.filter((x) => x !== k) : [...p, k])}><span className="grow">{on ? '✓ ' : ''}{T(n)}<small>{T(sub)}</small></span><b>+${amt}</b></button> })}
                <button className={'chip' + (!mx.length ? ' on' : '')} onClick={() => setMx([])}><span className="grow">{T('No thanks, exterior only')}</span></button></div>
                <button className="btn block" onClick={() => { const v = [...mx]; setMx([]); commit(v.length ? EXTRAS.filter(([k]) => v.includes(k)).map((x) => x[1]).join(' + ') : 'No thanks, exterior only', { extras: v }, 'extras') }}>{T('Continue')}{d.size ? ' · $' + (baseOf('exterior', d) + EXTRAS.filter(([k]) => mx.includes(k)).reduce((n, x) => n + x[3], 0)) : ''}</button></div>}
              {(quick.length > 0 || saved.length > 0) && <div className="tray" role="group" aria-label={trayLabel || 'Options'}>
                {trayLabel && <span className="eyebrow">{T(trayLabel)}</span>}
                <div className={quick.length && grid ? 'tray-grid' : vp.phone && quick.length ? 'tray-list' : 'tray-chips wrap2'}>
                  {prevOwn && <button className="chip on own" onClick={() => { setDraft(prevAns); setFree(true); setTimeout(() => ta.current && ta.current.focus(), 0) }}><span className="yours">{T('Your words')}</span>“{prevAns}”</button>}
                  {quick.map((q, i) => <button key={q} className={'chip' + ((step && step.kind === 'confirm' && i === 0 && !prevAns) || (step && step.key === 'extraPref' && q === PREFS[1] && !prevAns && !prevVal) || q === prevAns || q === prevVal ? ' on' : '') + (SUB[q] || BOOKNOW.test(q) ? ' two' : '')} aria-pressed={q === prevAns || q === prevVal || undefined} disabled={!!(step && step.key === 'confirmed' && !agree)} onClick={() => choose(q)}>{(q === prevAns || (q === prevVal && !prevOwn)) && <span className="yours">{T('Your answer')}</span>}{!vp.touch && step && step.kind === 'choice' && !resetAsk && <kbd>{i + 1}</kbd>}{step && step.kind === 'confirm' && /Apple/.test(q) && <Wallet size={16} />}{step && step.kind === 'confirm' && /card/i.test(q) && <CreditCard size={16} />}<span className="grow">{T(q)}{SUB[q] && <small>{T(SUB[q])}</small>}{/* T11: the card is charged after the wash, so the button says Book, not Pay */}{BOOKNOW.test(q) && <small className="booknote">{T('Charged after the wash')}</small>}</span></button>)}
                  {saved.map((v) => <button key={v} className="chip" onClick={() => { if (phoneForm) { setDraft(v); setTimeout(() => ta.current && ta.current.focus(), 0) } else submit(v) }}>Use {v}</button>)}
                </div>{step && step.key === 'confirmed' && !agree && <span className="muted xs">{T('Tick the box above to continue.')}</span>}</div>}
              {step && step.key === 'phone' && !phoneForm && <><label className="ck"><input id="f-sms" type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span>{T('Text me updates about my wash. Message and data rates may apply. Reply STOP to opt out.')}</span></label>{es ? <span className="muted xs legal" lang="es">Al continuar, aceptas los <button type="button" className="lnk" onClick={() => setLegal('terms')}>Términos del Servicio</button> y la <button type="button" className="lnk" onClick={() => setLegal('privacy')}>Política de Privacidad</button> de {NAME}.</span> : <span className="muted xs legal">By continuing, you agree to the {NAME} <button type="button" className="lnk" onClick={() => setLegal('terms')}>Terms of Service</button> and <button type="button" className="lnk" onClick={() => setLegal('privacy')}>Privacy Policy</button>.</span>}<Phase2><span className="muted xs">{es ? 'Si te detienes aquí, enviamos un solo recordatorio en 24 horas.' : 'If you stop here we send one reminder within 24 hours.'}</span></Phase2></>}
              {phoneForm && <form className="formcard" autoComplete="on" onSubmit={(e) => { e.preventDefault(); submit(draft) }}>
                <label className="field"><span>Mobile number</span><input id="composer" ref={ta} className="input" value={draft} {...INPUT.phone} placeholder="(650) 555-0123" enterKeyHint="next" onChange={(e) => setDraft(e.target.value)} /></label>
                <label className="ck"><input id="f-sms" type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span>Text me updates about my wash. Message and data rates may apply. Reply STOP to opt out.</span></label>
                <div className="row"><button className="btn grow" disabled={!draft.trim()}>Continue</button><button type="button" className="btn icon ghost" aria-label="Answer by voice" onClick={() => voice.start()}><Mic size={20} /></button><button type="button" className="btn icon ghost" aria-label="Type freely or ask a question" onClick={() => { setFree(true); setTimeout(() => ta.current && ta.current.focus(), 0) }}><MessageSquareText size={20} /></button></div>
                <span className="muted xs legal">By continuing, you agree to the {NAME} <button type="button" className="lnk" onClick={() => setLegal('terms')}>Terms of Service</button> and <button type="button" className="lnk" onClick={() => setLegal('privacy')}>Privacy Policy</button>.</span></form>}
              {step && step.key === 'details' && !formDetails && <button className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setFormDetails(true)}>{T('Fill in a form instead')}</button>}
              {step && step.cards && <span className="muted xs">{T('Choose a service above')}{vp.touch ? '' : es ? ' o presiona 1, 2 o 3' : ' or press 1, 2 or 3'}.</span>}
              {step && (step.kind === 'form' || step.key === 'phone') && free && <button className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setFree(false)}>{T('← Back to the form')}</button>}
              {composer}</>}
          {vp.desktop && !isForm && <span className="muted xs">{es ? 'Enter para enviar · los números eligen una opción · / va al cuadro de texto · escribe “back” para la pregunta anterior' : 'Enter to send · number keys pick an option · / jumps to the box · type “back” for the previous question'}</span>}
        </div></div>
      </div>
      <aside className="summary" aria-label="Your request"><h2 className="h2">{T('Your request')}</h2><p className="muted small" style={{ marginBottom: 14 }}>{T('Fills in as you answer. Click a line to change it.')}</p><Summary /></aside>
    </div>
    <CardSheet open={cardOpen} keepOption onClose={() => setCardOpen(false)} cta="Add card, pay after the wash" onDone={(label, k) => { setCardOpen(false); keepRef.current = k !== false; setKeep(k !== false); if (k !== false) set((p) => ({ me: { ...p.me, card: label } })); submit('Card added: ' + label) }} />
    <Sheet open={walletOpen} onClose={() => setWalletOpen(false)} title="Apple Pay"><div className="card stack" style={{ '--g': '6px' }}><div className="row between"><b>WashCarts</b><span>{price}</span></div>{creditOf(d) > 0 && <div className="row between"><span>Credit</span><span>−${creditOf(d)}</span></div>}{d.tip > 0 && <div className="row between"><span>Tip</span><span>${d.tip}</span></div>}<div className="row between"><b>Total</b><span className="big" style={{ fontSize: '1.4rem' }}>{byCard(d) && net(d) !== null ? '$' + dueOf(d) : price}</span></div><span className="muted small">{d.service && SERVICES[d.service].name} · charged after the wash</span></div>
      <Btn onClick={() => { setWalletOpen(false); submit('Apple Pay added') }}><Wallet size={18} />Confirm with Face ID</Btn><span className="muted xs">Sample: on a phone this opens Apple Pay or Google Pay. Nothing is charged.</span></Sheet>
    <Sheet open={!!legal} onClose={() => setLegal(null)} title={legal === 'terms' ? 'Terms of Service' : 'Privacy Policy'}><p className="muted small">Placeholder outline. The final text needs legal review before launch.</p>{legal && <LegalBody kind={legal} />}<Btn onClick={() => setLegal(null)}>Back to the chat</Btn></Sheet>
    <Sheet open={sum} onClose={() => setSum(false)} title={T('My request')}><p className="muted small">{T('What you’ve told us so far. Tap a line to change it.')}</p><Summary /></Sheet>
    <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit ? (es ? 'Cambiar ' + T(LABEL[edit]).toLowerCase() : 'Change ' + LABEL[edit].toLowerCase()) : ''}>
      {edit && <><p className="muted small">{d[edit] !== undefined ? (es ? `Ahora: ${TV(show(edit, d))}. ` : `Now: ${show(edit, d)}. `) : ''}{DEPS[edit] && edit !== 'zip' ? (es ? 'Lo que depende de esto se pregunta de nuevo; lo demás se conserva.' : 'Anything that depends on it is asked again; the rest is kept.') : es ? 'Tus otras respuestas se conservan.' : 'Your other answers are kept.'}</p>
        {eopts.length > 0 && <div className="tray-list">{eopts.filter((o) => o !== 'Street parking').map((o) => <button key={o} className={'chip' + (show(edit, d) === o ? ' on' : '') + (SUB[o] ? ' two' : '')} onClick={() => applyEdit(edit, o)}><span className="grow">{T(o)}{SUB[o] && <small>{T(SUB[o])}</small>}</span></button>)}</div>}
        {!eopts.length && <form className="stack" onSubmit={(e) => { e.preventDefault(); applyEdit(edit, editVal) }}>
          <input id="edit-val" className="input" autoFocus value={editVal} onChange={(e) => { setEditVal(e.target.value); setEditErr('') }} {...(INPUT[edit] || {})} />
          <button className="btn" disabled={!editVal.trim() && !['email', 'note'].includes(edit)}>{es ? 'Guardar' : 'Save'}</button></form>}
        {eopts.length > 0 && <form className="stack ownedit" onSubmit={(e) => { e.preventDefault(); if (editVal.trim()) applyEdit(edit, editVal) }}>
          <label className="field"><span>{es ? 'O dilo con tus palabras' : 'Or say it in your own words'}</span>
            <span className="row" style={{ '--g': '8px' }}><input id="edit-own" className="input grow" value={editVal} placeholder={edit === 'parked' ? 'e.g. in my garage at home' : edit === 'access' ? 'e.g. my neighbor has the key' : 'Type your answer'} onChange={(e) => { setEditVal(e.target.value); setEditErr('') }} enterKeyHint="send" />
            <button className="btn icon send" aria-label="Save my answer" disabled={!editVal.trim()}><ArrowUp size={18} /></button></span></label></form>}
        {editErr && <span className="err">{T(editErr)}</span>}</>}
    </Sheet>
  </div>
}
const FragMsg = ({ m, rich, canEdit, onEdit, touch, tag, tr = (x) => x }) => <>
  {m.text && (canEdit
    ? <button className="b me tap" onClick={onEdit} aria-label={`Your answer: ${m.text}. Change it`}>{tr(m.text)}{m.edited && <span className="xs" style={{ opacity: .75 }}> · edited</span>}<Pencil size={13} style={{ marginLeft: 8, opacity: touch ? .7 : undefined }} className="pen" /></button>
    : <div className={m.who === 'note' ? 'note' : 'b ' + m.who}>{m.who === 'me' ? tr(m.text) : m.text}</div>)}
  {tag && <div className="p2line">{tag}</div>}
  {m.rich && rich(m)}</>
