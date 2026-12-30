import { levelFor } from '@/features/booking/utils/request'

/* ---- shared matching rules (team assignment, washer offers, customer promises read the same ones) ---- */

export const washerOf = (s: any, id?: string | null) =>
  id ? s.washers.find((w: any) => w.id === id) : undefined

const listOf = (a: unknown): string[] => (Array.isArray(a) ? a : String(a || '').split(/,\s*/))

/* customer's own picks about washers: "don't send again" and "send again", kept on their profile */
export const blockedFor = (s: any, r: any): string[] =>
  r.mine || r.customer === (s.me && s.me.name) ? s.me.blocked || [] : []

export const preferredFor = (s: any, r: any): string | null =>
  r.prefer || (r.mine || r.customer === (s.me && s.me.name) ? s.me.preferred : null)

/* can this washer take this job? every rule that says no, in plain words, so the team sees why */
export const whyNot = (s: any, r: any, w: any): string[] => {
  const no: string[] = []
  const badges = w.badges || []
  if (w.hold) no.push('On hold')
  if (!w.online) no.push('Offline')
  if (
    r.service === 'shop'
      ? w.kind !== 'Detail shop'
      : r.service === 'mobile'
        ? w.kind !== 'Mobile detailer'
        : w.kind !== 'Individual washer'
  )
    no.push('Doesn’t do this service')
  if (r.area && !/^\d/.test(r.area) && !listOf(w.areas).includes(r.area))
    no.push('Not in ' + r.area)
  if (w.miles > 20) no.push('More than 20 miles from their live location')
  if (r.service !== 'shop' && (w.level || 1) < levelFor(r))
    no.push('Needs kit level ' + levelFor(r))
  if (r.special && r.service !== 'shop' && !badges.includes('sensitive'))
    no.push('No Sensitive surfaces badge')
  if (blockedFor(s, r).includes(w.id)) no.push('Customer asked not to send them again')
  if ((r.excluded || []).includes(w.id)) no.push('Swapped out of this job')
  return no
}

/* the booked window of a request, and the washer's other accepted jobs on that day (S-10.2) */
const LIVE_JOB = ['matched', 'enroute', 'arrived', 'washing']

export const winOf = (r: any): { day: string; a: number; b: number; label: string } | null => {
  const m = /(\d{1,2})(?::\d\d)?\s*(AM|PM)?\s*[–-]\s*(\d{1,2})(?::\d\d)?\s*(AM|PM)/i.exec(
    (r && r.when) || '',
  )
  if (!m) return null
  const h = (x: string, ap?: string) => (Number(x) % 12) + (/pm/i.test(ap || '') ? 12 : 0)
  const b = h(m[3], m[4])
  let a = h(m[1], m[2] || m[4])
  if (a >= b) a -= 12
  return { day: r.when.split(',')[0].trim(), a, b, label: m[0] }
}

export const jobsAt = (
  s: any,
  r: any,
  w: any,
  f: (
    o: { day: string; a: number; b: number },
    me: { day: string; a: number; b: number },
    x: any,
  ) => boolean,
): any => {
  const me = winOf(r)
  if (!me) return null
  return s.requests.find((x: any) => {
    const o = x.id !== r.id && x.washerId === w.id && LIVE_JOB.includes(x.status) && winOf(x)
    return o && o.day === me.day && f(o, me, x)
  })
}

/* S-7.8 (Phase 2): two jobs back to back at different addresses need 30 minutes of travel between them */
export const nearFor = (s: any, r: any, w: any) =>
  jobsAt(s, r, w, (o, me, x) => x.address !== r.address && (o.b === me.a || o.a === me.b))

export const TRAVEL_NO = 'Overlaps another job (30 min travel needed)'

/* E-30.5 (later): an answer the team added and published in Setup, matched on the words of its question */
const kbWords = (x: unknown): string[] =>
  String(x || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2)

export const kbFind = (s: any, t: string): any => {
  if (s?.flags?.pilotOnly) return null
  const q = kbWords(t)
  if (q.length < 2) return null
  return (
    ((s.setup && s.setup.kb) || []).find((k: any) => {
      if (k.draft || !k.added) return false
      const kq = kbWords(k.q)
      return kq.length > 0 && kq.filter((w) => q.includes(w)).length / kq.length >= 0.7
    }) || null
  )
}

/* suggestion order: customer's preferred washer first, then nearest, then rating */
export const suggestFor = (s: any, r: any) => {
  const pref = preferredFor(s, r)
  const all = s.washers.map((w: any) => ({ w, no: whyNot(s, r, w), pref: w.id === pref }))
  const ok = all
    .filter((x: any) => !x.no.length)
    .sort(
      (a: any, b: any) =>
        b.pref - a.pref || a.w.miles - b.w.miles || (b.w.rating || 0) - (a.w.rating || 0),
    )
  return { ok, out: all.filter((x: any) => x.no.length) }
}
