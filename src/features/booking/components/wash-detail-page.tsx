import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Star } from 'lucide-react'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Badge, Btn, Empty, KV, Section, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { StripePaymentBox } from '@/features/payment/components/stripe-payment-box'
import { getBookingPaymentIntent } from '@/features/payment/payment.api'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'
import { cancelBooking, fetchBooking, rateBooking } from '../booking.api'
import type { BookingRes } from '../booking.types'
import {
  bookingTitle,
  formatCents,
  formatStamp,
  paymentStatusLabel,
  priceLabel,
  scheduleLabel,
  sizeLabel,
} from '../booking.utils'
import { BookingImages } from './booking-images'
import { Tracker } from './tracker'

const CANCELLABLE = ['matching', 'matched', 'enroute', 'arrived']

/* One customer booking: status, details, washer company, before/after photos,
 * timeline, cancel and (once done) rating (GET /v1/booking/:id). */
export function WashDetailPage({ id }: { id: number }) {
  return <AuthGate surface="customer">{() => <WashDetail id={id} />}</AuthGate>
}

function WashDetail({ id }: { id: number }) {
  const queryClient = useQueryClient()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const {
    data: b,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => fetchBooking(id),
    refetchInterval: 10000,
  })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['booking', id] })

  const cancel = async () => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      await cancelBooking(id)
      await refresh()
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not cancel the wash.')
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <Page back="washes" title="Wash">
        <p className="muted">Loading…</p>
      </Page>
    )
  }
  if (error || !b) {
    const notFound = (error as { response?: { status?: number } })?.response?.status === 404
    return (
      <Page back="washes" title="Wash">
        <Empty
          title={notFound ? 'Wash not found' : 'Could not load this wash'}
          sub={
            notFound ? 'It may belong to another account.' : 'Check the connection and try again.'
          }
        >
          <Btn to="washes">My washes</Btn>
        </Empty>
      </Page>
    )
  }

  const washer = b.washerCompany
  const paymentStatus = b.paymentStatus || 'unpaid'
  const needsPayment =
    b.priceCents > 0 &&
    b.status !== 'cancelled' &&
    b.status !== 'paid' &&
    (paymentStatus === 'pending' || paymentStatus === 'failed' || paymentStatus === 'unpaid')
  return (
    <Page
      back="washes"
      title={bookingTitle(b)}
      sub={scheduleLabel(b)}
      actions={<Status r={{ status: b.status }} />}
    >
      {b.status !== 'cancelled' && <Tracker status={b.status} />}

      {b.status === 'cancelled' && (
        <div className="card stack" style={cssVars({ '--g': '4px' })}>
          <b>This wash was cancelled</b>
          {b.cancelReason && <span className="small muted">{b.cancelReason}</span>}
        </div>
      )}

      {b.status === 'matching' && (
        <div className="card stack" style={cssVars({ '--g': '4px' })}>
          <b>Finding your washer</b>
          <span className="small muted">
            You will be matched with a washer shortly. Once a washer is assigned, this page updates.
          </span>
        </div>
      )}

      {b.priceCents > 0 && b.status !== 'cancelled' && (
        <Section title="Payment">
          {paymentStatus === 'authorized' ? (
            <div className="card row between">
              <span className="grow">
                <b style={{ display: 'block' }}>Payment authorized</b>
                <span className="muted small">
                  We hold {priceLabel(b)} on your card and charge it when the wash is done.
                </span>
              </span>
              <Badge tone="info">Authorized</Badge>
            </div>
          ) : paymentStatus === 'captured' || b.status === 'paid' ? (
            <div className="card row between">
              <span className="grow">
                <b style={{ display: 'block' }}>Paid</b>
                <span className="muted small">{priceLabel(b)} charged after the wash.</span>
              </span>
              <Badge tone="ok">Paid</Badge>
            </div>
          ) : needsPayment ? (
            <PaymentSection booking={b} onConfirmed={() => void refresh()} />
          ) : null}
        </Section>
      )}

      {washer ? (
        <Section title="Your washer">
          <div className="card row">
            <span className="grow">
              <b style={{ display: 'block' }}>{washer.name}</b>
              <span className="muted small">
                {washer.kind ? washer.kind.replace(/_/g, ' ') : 'Washer'}
                {typeof washer.rating === 'number' ? ` · ★ ${washer.rating.toFixed(1)}` : ''}
                {typeof washer.jobsCompleted === 'number'
                  ? ` · ${washer.jobsCompleted} washes`
                  : ''}
              </span>
            </span>
            {washer.online === false && <span className="badge">Offline</span>}
          </div>
        </Section>
      ) : null}

      <Section title="Details">
        <div className="card">
          <KV
            rows={[
              [
                'Car',
                `${b.vehicleDescription} (${sizeLabel(b.size)})${b.vehiclePlate ? ` · ${b.vehiclePlate}` : ''}`,
              ],
              [
                'Where',
                `${b.addressLine1}${b.addressCity ? `, ${b.addressCity}` : ''}${b.addressZip ? ` ${b.addressZip}` : ''}`,
              ],
              ['Address note', b.addressNote],
              ['Condition', b.condition],
              [
                'Services',
                (b.items ?? [])
                  .filter((i) => i.kind === 'service')
                  .map((i) => `${i.name} (${formatCents(i.customerPriceCents)})`)
                  .join(', '),
              ],
              [
                'Add-ons',
                (b.items ?? [])
                  .filter((i) => i.kind === 'addon')
                  .map((i) => `${i.name} (${formatCents(i.customerPriceCents)})`)
                  .join(', '),
              ],
              ['Note', b.note],
              ['Price', priceLabel(b)],
            ]}
          />
        </div>
      </Section>

      <Section title="Photos">
        <BookingImages images={b.images} />
      </Section>

      {b.events && b.events.length > 0 && (
        <Section title="Timeline">
          <div className="list">
            {b.events.map((e) => (
              <div key={e.id} className="item">
                <span className="grow">
                  <b className="small" style={{ display: 'block' }}>
                    {e.message}
                  </b>
                  <span className="muted xs">{formatStamp(e.createdAt)}</span>
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {(b.status === 'done' || b.status === 'paid') && (
        <RatingSection booking={b} onRated={refresh} />
      )}

      {CANCELLABLE.includes(b.status) && (
        <div className="stack" style={cssVars({ '--g': '8px' })}>
          {err && (
            <span className="err" role="alert">
              {err}
            </span>
          )}
          <Btn kind="line" disabled={busy} onClick={() => void cancel()}>
            {busy ? 'Cancelling…' : 'Cancel this wash'}
          </Btn>
        </div>
      )}
    </Page>
  )
}

/* Card step for a booking whose payment is not authorized yet: fetches (or
 * creates) the PaymentIntent clientSecret and shows the Stripe PaymentElement. */
function PaymentSection({
  booking,
  onConfirmed,
}: {
  booking: BookingRes
  onConfirmed: () => void
}) {
  const intentQuery = useQuery({
    queryKey: ['booking-payment-intent', booking.id],
    queryFn: () => getBookingPaymentIntent(booking.id),
    staleTime: 0,
    retry: 1,
  })

  if (intentQuery.isLoading) return <p className="muted">Preparing payment…</p>
  if (intentQuery.error || !intentQuery.data) {
    return (
      <div className="card stack" style={cssVars({ '--g': '8px' })}>
        <b>Add a card to confirm the wash</b>
        <span className="err" role="alert">
          {extractApiErrorMessage(intentQuery.error) || 'Could not start the payment.'}
        </span>
        <Btn kind="line sm" onClick={() => void intentQuery.refetch()}>
          Try again
        </Btn>
      </div>
    )
  }
  const intent = intentQuery.data
  if (intent.paymentStatus === 'authorized' || intent.paymentStatus === 'captured') {
    return (
      <div className="card row between">
        <span className="grow">
          <b style={{ display: 'block' }}>Payment {paymentStatusLabel(intent.paymentStatus)}</b>
          <span className="muted small">Refresh to see the latest status.</span>
        </span>
        <Btn kind="line sm" onClick={onConfirmed}>
          Refresh
        </Btn>
      </div>
    )
  }

  return (
    <div className="stack" style={cssVars({ '--g': '8px' })}>
      {booking.paymentStatus === 'failed' && (
        <span className="err" role="alert">
          The last payment attempt failed. Try again with another card.
        </span>
      )}
      <span className="small muted">
        Add a card to hold {priceLabel(booking)}. The washer can start once the payment is
        authorized, and you are charged only after the wash is done.
      </span>
      <StripePaymentBox
        bookingId={booking.id}
        clientSecret={intent.clientSecret}
        amountCents={intent.amount}
        submitLabel={`Hold ${priceLabel(booking)} and confirm`}
        onConfirmed={onConfirmed}
      />
    </div>
  )
}

function RatingSection({ booking, onRated }: { booking: BookingRes; onRated: () => void }) {
  const [stars, setStars] = useState(0)
  const [review, setReview] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (booking.rating) {
    return (
      <Section title="Your rating">
        <div className="card stack" style={cssVars({ '--g': '6px' })}>
          <span className="row" aria-label={`You rated ${booking.rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star key={n} size={20} fill={n <= (booking.rating ?? 0) ? 'currentColor' : 'none'} />
            ))}
          </span>
          {booking.review && <span className="small">{booking.review}</span>}
        </div>
      </Section>
    )
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stars || busy) return
    setBusy(true)
    setErr('')
    try {
      await rateBooking(booking.id, stars, review)
      onRated()
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not send the rating.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title="Rate your washer" sub="How was the wash? It is optional.">
      <form className="card stack" style={cssVars({ '--g': '10px' })} onSubmit={submit}>
        <span className="row" style={cssVars({ '--g': '4px' })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className="btn icon"
              aria-label={`${n} stars`}
              onClick={() => setStars(n)}
            >
              <Star size={26} fill={n <= stars ? 'currentColor' : 'none'} />
            </button>
          ))}
        </span>
        <textarea
          className="input"
          rows={2}
          placeholder="Anything you want to add? (optional)"
          value={review}
          onChange={(e) => setReview(e.target.value)}
        />
        {err && (
          <span className="err" role="alert">
            {err}
          </span>
        )}
        <button className="btn" disabled={!stars || busy}>
          {busy ? 'Sending…' : 'Send rating'}
        </button>
      </form>
    </Section>
  )
}
