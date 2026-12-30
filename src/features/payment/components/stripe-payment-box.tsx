import { useQuery } from '@tanstack/react-query'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe, type Stripe } from '@stripe/stripe-js'
import { useState, type ReactNode } from 'react'
import { Btn } from '@/components/ui'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'
import type { PaymentIntentRes } from '@/features/booking/booking.types'
import { fetchPublishableKey, getBookingPaymentIntent } from '../payment.api'

/* Stripe.js is loaded once per publishable key. */
let stripeCache: { key: string; promise: Promise<Stripe | null> } | null = null
function stripeFor(publishableKey: string): Promise<Stripe | null> {
  if (!stripeCache || stripeCache.key !== publishableKey) {
    stripeCache = { key: publishableKey, promise: loadStripe(publishableKey) }
  }
  return stripeCache.promise
}

function formatAmount(cents: number): string {
  const dollars = cents / 100
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`
}

export interface StripePaymentBoxProps {
  bookingId: number
  clientSecret: string
  amountCents: number
  submitLabel?: string
  note?: ReactNode
  onConfirmed: (payment: PaymentIntentRes) => void
  onSkip?: () => void
  skipLabel?: string
}

/**
 * Card form (Stripe PaymentElement) for a booking's manual-capture
 * PaymentIntent. Confirming with Stripe.js holds the amount on the card; the
 * backend then captures it after the wash is done. After Stripe.js confirms,
 * POST /v1/booking/:id/payment-intent syncs the booking paymentStatus.
 */
export function StripePaymentBox(props: StripePaymentBoxProps) {
  const keyQuery = useQuery({
    queryKey: ['payment', 'publishable-key'],
    queryFn: fetchPublishableKey,
    staleTime: 5 * 60_000,
  })

  if (keyQuery.isLoading) return <p className="muted">Loading payment…</p>
  if (keyQuery.error || !keyQuery.data) {
    return (
      <span className="err" role="alert">
        {extractApiErrorMessage(keyQuery.error) || 'Payment is not configured.'}
      </span>
    )
  }

  return (
    <Elements
      key={props.clientSecret}
      stripe={stripeFor(keyQuery.data)}
      options={{ clientSecret: props.clientSecret }}
    >
      <PaymentForm {...props} />
    </Elements>
  )
}

function PaymentForm({
  bookingId,
  amountCents,
  submitLabel,
  note,
  onConfirmed,
  onSkip,
  skipLabel,
}: StripePaymentBoxProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements || busy) return
    setBusy(true)
    setErr('')
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.href },
      redirect: 'if_required',
    })
    if (result.error) {
      setErr(result.error.message || 'The card could not be confirmed.')
      setBusy(false)
      return
    }
    try {
      // Sync the booking paymentStatus from Stripe (webhook may not be set up locally).
      const payment = await getBookingPaymentIntent(bookingId)
      onConfirmed(payment)
    } catch (error) {
      setErr(
        extractApiErrorMessage(error) ||
          'Payment was confirmed, but the booking could not be updated. Refresh the page.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '12px' })} onSubmit={submit}>
      <PaymentElement />
      {note ?? (
        <span className="muted small">
          We hold {formatAmount(amountCents)} on your card now and charge it only after the wash is
          done.
        </span>
      )}
      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}
      <button className="btn cta block" disabled={!stripe || !elements || busy}>
        {busy ? 'Confirming…' : submitLabel || `Save card and hold ${formatAmount(amountCents)}`}
      </button>
      {onSkip && (
        <Btn kind="ghost sm" style={{ alignSelf: 'start' }} onClick={onSkip}>
          {skipLabel || 'Skip for now'}
        </Btn>
      )}
    </form>
  )
}
