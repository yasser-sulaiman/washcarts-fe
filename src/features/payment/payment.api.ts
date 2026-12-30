import { api, unwrap } from '@/lib/axios'
import type { PaymentIntentRes } from '@/features/booking/booking.types'

/** Stripe publishable key for Stripe.js (GET /v1/payment/publishable-key). */
export async function fetchPublishableKey(): Promise<string> {
  return unwrap<string>(await api.get('/v1/payment/publishable-key'))
}

/**
 * Returns the booking's PaymentIntent with its clientSecret, creating it if
 * the booking has none yet (POST /v1/booking/:id/payment-intent). It also
 * syncs the booking paymentStatus from Stripe, so calling it after Stripe.js
 * confirms the card updates the booking.
 */
export async function getBookingPaymentIntent(bookingId: number): Promise<PaymentIntentRes> {
  return unwrap<PaymentIntentRes>(await api.post(`/v1/booking/${bookingId}/payment-intent`))
}
