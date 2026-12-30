import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Empty, KV, Section, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { searchCompanies } from '@/features/account/account.api'
import { assignBooking, fetchBookingForRoot } from '@/features/booking/booking.api'
import {
  bookingTitle,
  formatCents,
  formatStamp,
  paymentStatusLabel,
  priceLabel,
  scheduleLabel,
  sizeLabel,
} from '@/features/booking/booking.utils'
import { BookingImages } from '@/features/booking/components/booking-images'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'

const ASSIGNABLE = ['matching', 'matched']

/* Root panel request detail: the booking, its timeline and photos, and the
 * assignment of a washer company (only online washer companies can be
 * assigned — the backend also refuses offline ones). */
export function RequestDetailPage({ id }: { id: number }) {
  return <AuthGate surface="team">{() => <RequestDetail id={id} />}</AuthGate>
}

function RequestDetail({ id }: { id: number }) {
  const queryClient = useQueryClient()
  const [washerId, setWasherId] = useState('')
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const bookingQuery = useQuery({
    queryKey: ['booking-root', id],
    queryFn: () => fetchBookingForRoot(id),
    refetchInterval: 15000,
  })
  const washersQuery = useQuery({
    queryKey: ['companies', 'washers'],
    queryFn: () => searchCompanies({ type: 'INDIVIDUAL_WASHER', pageSize: 100 }),
  })
  const b = bookingQuery.data
  const washers = washersQuery.data?.items ?? []

  const assign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!b || !washerId || busy) return
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      await assignBooking(b.id, Number(washerId))
      setMsg('Washer assigned. The booking is now matched.')
      await queryClient.invalidateQueries({ queryKey: ['booking-root', id] })
      await queryClient.invalidateQueries({ queryKey: ['all-bookings'] })
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not assign the washer.')
    } finally {
      setBusy(false)
    }
  }

  if (bookingQuery.isLoading) {
    return (
      <Page back="t-requests" title="Request">
        <p className="muted">Loading…</p>
      </Page>
    )
  }
  if (bookingQuery.error || !b) {
    return (
      <Page back="t-requests" title="Request">
        <Empty title="Request not found">
          <Btn to="t-requests">Back to requests</Btn>
        </Empty>
      </Page>
    )
  }

  const canAssign = ASSIGNABLE.includes(b.status)
  const assignableWashers = washers.filter((w) => w.online && !!w.stripeAccount)

  return (
    <Page
      back="t-requests"
      title={`Request #${b.id} · ${bookingTitle(b)}`}
      sub={scheduleLabel(b)}
      actions={<Status r={{ status: b.status }} ops />}
    >
      <Section
        title="Assign a washer"
        sub="Only online washer companies with a Stripe account can be assigned."
      >
        {canAssign ? (
          <form className="card stack" style={cssVars({ '--g': '10px' })} onSubmit={assign}>
            <label className="field">
              <span>Washer company</span>
              <select
                id="assign-washer"
                className="input"
                value={washerId}
                onChange={(e) => setWasherId(e.target.value)}
              >
                <option value="">Pick an online washer…</option>
                {washers.map((w) => (
                  <option key={w.id} value={w.id} disabled={!w.online || !w.stripeAccount}>
                    {w.name}
                    {!w.online ? ' (offline)' : !w.stripeAccount ? ' (no Stripe account)' : ''}
                  </option>
                ))}
              </select>
            </label>
            {b.washerCompany && (
              <span className="small muted">Currently assigned: {b.washerCompany.name}</span>
            )}
            {assignableWashers.length === 0 && (
              <span className="small muted">
                No washer company is online and set up for payouts right now.
              </span>
            )}
            {err && (
              <span className="err" role="alert">
                {err}
              </span>
            )}
            {msg && <span className="small">{msg}</span>}
            <button type="submit" className="btn cta block" disabled={!washerId || busy}>
              {busy ? 'Assigning…' : b.washerCompany ? 'Reassign washer' : 'Assign washer'}
            </button>
          </form>
        ) : (
          <div className="card">
            <span className="small muted">
              {b.washerCompany
                ? `Assigned to ${b.washerCompany.name}.`
                : 'This booking can no longer be assigned.'}
            </span>
          </div>
        )}
      </Section>

      <Section title="Details">
        <div className="card">
          <KV
            rows={[
              ['Customer company', b.customerCompany?.name || `#${b.customerCompanyId}`],
              ['Washer company', b.washerCompany?.name || 'Not assigned'],
              [
                'Car',
                `${b.vehicleDescription} (${sizeLabel(b.size)})${b.vehiclePlate ? ` · ${b.vehiclePlate}` : ''}`,
              ],
              [
                'Address',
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
              ['Customer pays', priceLabel(b)],
              [
                'Card fee',
                typeof b.cardFeeCents === 'number' ? formatCents(b.cardFeeCents) : undefined,
              ],
              [
                'Washer payout',
                typeof b.washerPayoutCents === 'number'
                  ? formatCents(b.washerPayoutCents)
                  : undefined,
              ],
              [
                'Platform net',
                typeof b.platformNetCents === 'number'
                  ? formatCents(b.platformNetCents)
                  : undefined,
              ],
              ['Payment', paymentStatusLabel(b.paymentStatus)],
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
    </Page>
  )
}
