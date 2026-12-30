import { api, unwrap, unwrapList } from '@/lib/axios'
import type { BookingListParams, BookingRes, CreateBookingReq } from './booking.types'

/* Booking endpoints (/v1/booking). */

function listParams(params: BookingListParams): Record<string, string | number> {
  const out: Record<string, string | number> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 50,
  }
  if (params.status) out.status = params.status
  if (params.washerCompanyId) out.washerCompanyId = params.washerCompanyId
  return out
}

/** Customer company's bookings (GET /v1/booking). */
export async function fetchBookings(params: BookingListParams = {}) {
  return unwrapList<BookingRes>(await api.get('/v1/booking', { params: listParams(params) }))
}

/** Washer company's assigned jobs (GET /v1/booking/jobs). */
export async function fetchWasherJobs(params: BookingListParams = {}) {
  return unwrapList<BookingRes>(await api.get('/v1/booking/jobs', { params: listParams(params) }))
}

/** Root panel overview of every booking (GET /v1/booking/all — root only). */
export async function fetchAllBookings(params: BookingListParams = {}) {
  return unwrapList<BookingRes>(await api.get('/v1/booking/all', { params: listParams(params) }))
}

/** One booking with its timeline (GET /v1/booking/:id). */
export async function fetchBooking(id: number): Promise<BookingRes> {
  return unwrap<BookingRes>(await api.get(`/v1/booking/${id}`, { params: { preloads: 'Events' } }))
}

/** Any booking with its timeline for the root panel (GET /v1/booking/all/:id). */
export async function fetchBookingForRoot(id: number): Promise<BookingRes> {
  return unwrap<BookingRes>(
    await api.get(`/v1/booking/all/${id}`, { params: { preloads: 'Events' } }),
  )
}

export async function createBooking(req: CreateBookingReq): Promise<BookingRes> {
  return unwrap<BookingRes>(await api.post('/v1/booking', req))
}

export async function updateBookingStatus(
  id: number,
  status: 'enroute' | 'arrived' | 'washing' | 'done',
): Promise<void> {
  await api.put(`/v1/booking/${id}/status`, { status })
}

/**
 * ROOT assigns (or reassigns) a washer company to a booking by id
 * (POST /v1/booking/:id/assign — root-only; the booking is looked up across
 * companies, so no targetCompanyId is needed).
 */
export async function assignBooking(id: number, washerCompanyId: number): Promise<void> {
  await api.post(`/v1/booking/${id}/assign`, { washerCompanyId })
}

export async function cancelBooking(id: number, reason?: string): Promise<void> {
  await api.post(`/v1/booking/${id}/cancel`, reason ? { reason } : {})
}

export async function rateBooking(id: number, rating: number, review?: string): Promise<void> {
  await api.post(`/v1/booking/${id}/rate`, { rating, review: review?.trim() || undefined })
}
