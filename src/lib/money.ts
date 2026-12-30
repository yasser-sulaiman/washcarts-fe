import { pilotOnly, type PhaseSource } from '@/config/phases'
import { EXTRAS, PAYOUT, SERVICES, type ServiceKey } from '@/config/services'

/* prices are whole dollars in the prototype */
export const priceOf = (r: { price: number | string }): string =>
  typeof r.price === 'number' ? '$' + r.price : r.price

export const priceTag = (k: ServiceKey, size?: string): string => {
  const p = SERVICES[k].price[size || 'Sedan']
  return p ? '$' + p : 'Quote'
}

/* E-30.1: prices edited in Setup (setup.prices, Phase 2) are what every price helper, the chat and the offers read. With no edits, or with "Pilot only" on, the sample prices stay exactly as they are */
const PKEY: Record<string, string> = {
  'ext-sedan': 'Sedan',
  'ext-suv': 'SUV',
  'ext-large': 'Large SUV or truck',
}
const BASE = {
  c: { ...SERVICES.exterior.price },
  w: { ...PAYOUT.exterior },
  ic: EXTRAS[0].amount ?? 0,
  iw: EXTRAS[0].pay ?? 0,
}

export const applyPrices = (s?: PhaseSource | null): void => {
  const o: Record<string, { c?: number; w?: number }> = pilotOnly(s)
    ? {}
    : (s?.setup?.prices as Record<string, { c?: number; w?: number }>) || {}
  const n = (v: unknown, d: number): number => (typeof v === 'number' && v >= 0 ? v : d)
  Object.entries(PKEY).forEach(([k, size]) => {
    SERVICES.exterior.price[size] = n((o[k] || {}).c, BASE.c[size])
    PAYOUT.exterior[size] = n((o[k] || {}).w, BASE.w[size])
  })
  EXTRAS[0].amount = n((o.interior || {}).c, BASE.ic)
  EXTRAS[0].pay = n((o.interior || {}).w, BASE.iw)
}
