import { EXTRAS } from '@/config/services'

/* ---- request helpers shared by the customer, washer and team screens.
 * The sample data (store/app.store.ts) is untyped while the screens move to
 * features/, so the request objects are taken as `any` here. ---- */

/* special care: what the chat saved on the request (fabric top, matte, wrap/PPF, ceramic) */
export const careOf = (r: any) => {
  if (!r.special) return null
  const bits: string[] = []
  if (r.top === 'Fabric top') bits.push('fabric top')
  if (r.finish && !/^No special|^Not sure/.test(r.finish)) bits.push(r.finish.toLowerCase())
  if (r.finish && /^Not sure/.test(r.finish)) bits.push('finish to check from a photo')
  return {
    label: 'Special care' + (bits.length ? ' · ' + bits.join(', ') : ''),
    steps: [
      r.top === 'Fabric top' &&
        'No pressure water on the fabric top: fabric cleaner and a soft brush, then dry by hand',
      /matte/i.test(r.finish || '') && 'Matte paint: no wax, no polish, matte-safe soap only',
      /wrap|ppf/i.test(r.finish || '') &&
        'Wrap or PPF: no abrasive products, keep the pressure low at the edges',
      /ceramic/i.test(r.finish || '') &&
        'Ceramic coating: pH-neutral soap, no wax over the coating',
    ].filter(Boolean) as string[],
  }
}

/* every add-on on the request, from the chat list (several) or the older single field */
export const addsOf = (r: any): string[] => {
  const names: Record<string, string> = {
    interior: 'Quick interior',
    windows: 'Interior windows',
    wax: 'Exterior wax',
  }
  const fromChat = (r.extras || []).map((k: string) => names[k] || k)
  const fromField =
    r.addon && !/^No thanks/.test(r.addon)
      ? [r.addon.replace(/^Add (a )?/, '').replace(/^./, (c: string) => c.toUpperCase())]
      : []
  const later = (r.adds || []).map((a: any) => a.label)
  return [...new Set([...(fromChat.length ? fromChat : fromField), ...later])]
}

/* kit level a job needs: 1 bucket + waterless, 2 adds pressure washer + vacuum (inside work), 3 own water and power (detailing) */
export const levelFor = (r: any): number =>
  r.service === 'mobile'
    ? 3
    : (r.extras || []).some((k: string) => k === 'interior' || k === 'windows') ||
        /interior|window/i.test(r.addon || '')
      ? 2
      : 1

/* A07: wax is never offered on a matte finish */
export const extrasFor = (r: any, mine?: boolean) => {
  const has = (k: string) => (r.adds || []).some((a: any) => a.k === k)
  const ins = /interior|window/i.test(r.addon || '')
  const matte = /matte/i.test(r.finish || '')
  return EXTRAS.filter(
    (e) =>
      !has(e.k) &&
      r.service !== 'shop' &&
      !(mine && e.team) &&
      !(matte && e.k === 'wax') &&
      (e.k === 'interior'
        ? r.service === 'exterior' && !/interior/i.test(r.addon || '')
        : e.k === 'windows'
          ? r.service === 'exterior' && !ins
          : e.k === 'wax' || e.k === 'dirty'
            ? r.service === 'exterior'
            : true),
  )
}

export const extraPending = (r: any): boolean =>
  !!(r.extra && ['asked', 'team'].includes(r.extra.status))

export const acceptExtra = (x: any, opt: any = {}) => {
  const e = x.extra
  const cat = EXTRAS.find((c) => c.k === (e.k || 'dirty')) || EXTRAS[3]
  const pay = cat.pay !== undefined ? cat.pay : Math.round(e.amount / 2)
  const p: any = {
    price: (typeof x.price === 'number' ? x.price : 0) + e.amount,
    payout: (x.payout || 0) + pay,
    extra: { ...e, status: 'accepted', at: Date.now() },
    adds: [...(x.adds || []), { k: cat.k, label: e.label || cat.label, amount: e.amount }],
  }
  if (cat.k === 'interior') p.addon = 'Add a quick interior'
  if (cat.k === 'windows' && !/interior/i.test(x.addon || '')) p.addon = 'Add interior windows'
  if (cat.inside && !/interior|window/i.test(x.addon || '')) {
    p.access = opt.access
    p.valuables = 'Removing valuables'
    p.valuablesAt = new Date().toISOString()
    if (!x.pin) p.pin = String(1000 + Math.floor(Math.random() * 9000))
  }
  return p
}

/* the car gets opened (interior add-on or detailing), so the washer needs the customer's start PIN */
export const opensCar = (r: any): boolean =>
  r.service === 'mobile' || /interior|inside/i.test(r.addon || '')
export const needsPin = (r: any): boolean => opensCar(r) && r.access !== 'remote'

/* hours until the booked start; requests made in the chat carry startAt, older sample ones are treated as far away */
export const hoursUntil = (r: any): number =>
  r.startAt ? (r.startAt - Date.now()) / 36e5 : Infinity

export const tipOpen = (r: any): boolean =>
  r.status === 'paid' && !r.tip && (!r.paidAt || Date.now() - r.paidAt < 864e5) && !!r.paidAt
