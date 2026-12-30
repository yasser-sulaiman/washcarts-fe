import { pilotOnly, type PhaseSource } from '@/config/phases'
import { useStore } from '@/store/use-store'

/* S-23.4 (Phase 2): Spanish copy for the customer chrome: home hero, wash
 * status headings and steps. Texts follow the ES column of the SMS list.
 * Prototype helper while screens are still English-only; new code uses
 * react-i18next (`useTranslation`) with the locale files in ./locales. */
export const ES: Record<string, string> = {
  'Now washing in Palo Alto': 'Ya lavamos en Palo Alto',
  'Book a wash for me!': '¡Reserva mi lavado!',
  'Finding your washer': 'Buscando tu lavador',
  'is confirmed': 'está confirmado',
  'is on the way': 'va en camino',
  'is here': 'ya llegó',
  'is washing your car': 'está lavando tu auto',
  'Your car is done': 'Tu auto está listo',
  'This wash was cancelled': 'Este lavado fue cancelado',
  'Your wash': 'Tu lavado',
  'We couldn’t charge your card': 'No pudimos cobrar tu tarjeta',
  'We’re confirming your price': 'Estamos confirmando tu precio',
  Requested: 'Solicitado',
  'Washer assigned': 'Lavador asignado',
  'On the way': 'En camino',
  Arrived: 'Llegó',
  Washing: 'Lavando',
  Done: 'Listo',
}

export const isEs = (s: PhaseSource) => s.lang === 'es' && !pilotOnly(s)

export type T = ((en: string) => string) & { es: boolean }

/* translate a prototype English string to the Spanish chrome copy when the customer switched the chat to Spanish */
export function useT(): T {
  const { s } = useStore()
  const es = isEs(s)
  const t = ((en: string) => (es && ES[en]) || en) as T
  t.es = es
  return t
}
