import type { BookingRes } from './booking.types'

export const SIZE_LABEL: Record<string, string> = {
  sedan: 'Sedan',
  suv: 'SUV',
  large_suv_or_truck: 'Large SUV or truck',
}

/** Formats whole cents as dollars: 5599 → $55.99, 5000 → $50. */
export function formatCents(cents: number): string {
  const dollars = cents / 100
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`
}

/** Names of the booking's services and add-ons, e.g. "Exterior wash + Inside windows". */
export function bookingTitle(b: Pick<BookingRes, 'items'>): string {
  const names = (b.items ?? []).map((i) => i.name)
  return names.length ? names.join(' + ') : 'Wash'
}

/** RFC3339 timestamp with the browser's local offset (not UTC), so the
 * backend's "window must be on scheduledDate" check sees the local day. */
export function localISO(date: Date): string {
  const pad = (n: number) => String(Math.abs(n)).padStart(2, '0')
  const offset = -date.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const oh = pad(Math.floor(Math.abs(offset) / 60))
  const om = pad(Math.abs(offset) % 60)
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:00${sign}${oh}:${om}`
  )
}

/** Builds the RFC3339 window for a date (YYYY-MM-DD) and "HH:MM-HH:MM". */
export function buildWindow(
  date: string,
  window: string,
): { windowStart: string; windowEnd: string } | null {
  const [start, end] = window.split('-')
  if (!date || !start || !end) return null
  const startAt = new Date(`${date}T${start}:00`)
  const endAt = new Date(`${date}T${end}:00`)
  if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) return null
  if (endAt <= startAt) return null
  return { windowStart: localISO(startAt), windowEnd: localISO(endAt) }
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatStamp(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function scheduleLabel(b: BookingRes): string {
  const day = formatDate(`${b.scheduledDate}T12:00:00`)
  if (b.flexible) return `${day} · Flexible`
  if (!b.windowStart || !b.windowEnd) return day
  return `${day} · ${formatTime(b.windowStart)}–${formatTime(b.windowEnd)}`
}

export function priceLabel(b: BookingRes): string {
  return formatCents(b.priceCents)
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: 'Not set up',
  pending: 'Card needed',
  authorized: 'Authorized (held)',
  captured: 'Paid',
  failed: 'Payment failed',
  cancelled: 'Hold released',
}

export function paymentStatusLabel(status?: string): string {
  return status ? PAYMENT_STATUS_LABEL[status] || status : ''
}

export function sizeLabel(size: string): string {
  return SIZE_LABEL[size] || size
}
