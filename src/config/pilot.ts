/* Pilot ZIPs: a net price, the card step and the 15-minute promise only here (WashCarts fiyat ve kurallar, 14 Dec 2026) */
export const AREAS = [
  'Palo Alto',
  'Menlo Park',
  'Mountain View',
  'Los Altos',
  'Redwood City',
  'San Mateo',
  'Sunnyvale',
  'Cupertino',
]

export const PILOT: Record<string, string[]> = {
  'Palo Alto': ['94301', '94303', '94304', '94306'],
  'Redwood City': ['94061', '94062', '94063', '94065'],
}

/* The Setup screen can add ZIPs at runtime (window.__wcZips, kept in sync by the app store). */
export function zipArea(z: string): string | undefined {
  const area = Object.keys(PILOT).find((a) => PILOT[a].includes(z))
  if (area) return area
  if (typeof window !== 'undefined' && (window.__wcZips || []).includes(z)) return z
  return undefined
}
