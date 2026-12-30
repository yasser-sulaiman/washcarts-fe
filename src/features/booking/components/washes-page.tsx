import { useQuery } from '@tanstack/react-query'
import { Car } from 'lucide-react'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Empty, Seg, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { AppLink } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { fetchBookings } from '../booking.api'
import type { BookingRes, BookingStatus } from '../booking.types'
import { bookingTitle, priceLabel, scheduleLabel, sizeLabel } from '../booking.utils'

type Tab = 'upcoming' | 'past' | 'cancelled'

function tabOf(status: BookingStatus): Tab {
  if (status === 'cancelled') return 'cancelled'
  if (status === 'done' || status === 'paid') return 'past'
  return 'upcoming'
}

/* The customer company's bookings (GET /v1/booking). */
export function WashesPage() {
  return <AuthGate surface="customer">{() => <WashesList />}</AuthGate>
}

function WashesList() {
  const [tab, setTab] = useState<Tab>('upcoming')
  const { data, isLoading, error } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => fetchBookings({ pageSize: 100 }),
  })
  const items: BookingRes[] = data?.items ?? []
  const list = items.filter((b) => tabOf(b.status) === tab)

  return (
    <Page
      title="My washes"
      actions={
        <Btn kind="cta sm" to="book">
          Book a wash
        </Btn>
      }
    >
      <Seg
        options={[
          ['upcoming', 'Upcoming'],
          ['past', 'Completed'],
          ['cancelled', 'Cancelled'],
        ]}
        value={tab}
        onChange={(v) => setTab(v as Tab)}
      />
      {isLoading ? (
        <p className="muted">Loading your washes…</p>
      ) : error ? (
        <Empty title="Could not load your washes" sub="Check the connection and try again." />
      ) : list.length ? (
        <div className="stack" style={cssVars({ '--g': '10px' })}>
          {list.map((b) => (
            <AppLink key={b.id} to={`wash-${b.id}`} className="card tap row">
              <span className="ic">
                <Car size={19} />
              </span>
              <span className="grow">
                <b style={{ display: 'block' }}>{bookingTitle(b)}</b>
                <span className="muted small">
                  {scheduleLabel(b)} · {b.vehicleDescription} ({sizeLabel(b.size)})
                </span>
              </span>
              <span className="stack" style={cssVars({ '--g': '4px', alignItems: 'flex-end' })}>
                <b className="num">{priceLabel(b)}</b>
                <Status r={{ status: b.status }} />
              </span>
            </AppLink>
          ))}
        </div>
      ) : (
        <Empty
          icon={Car}
          title={
            tab === 'upcoming'
              ? 'No upcoming washes'
              : tab === 'past'
                ? 'No completed washes yet'
                : 'Nothing here yet'
          }
          sub={tab !== 'cancelled' ? 'Book one in about a minute.' : undefined}
        >
          {tab !== 'cancelled' && <Btn to="book">Book a wash</Btn>}
        </Empty>
      )}
    </Page>
  )
}
