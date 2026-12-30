import { useQuery } from '@tanstack/react-query'
import { Inbox } from 'lucide-react'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Empty, Seg, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { fetchAllBookings } from '@/features/booking/booking.api'
import type { BookingRes, BookingStatus } from '@/features/booking/booking.types'
import {
  bookingTitle,
  priceLabel,
  scheduleLabel,
  sizeLabel,
} from '@/features/booking/booking.utils'
import { AppLink } from '@/lib/router'
import { cssVars } from '@/lib/style'

type Tab = 'open' | 'active' | 'done' | 'all'

function tabOf(status: BookingStatus): Tab {
  if (status === 'matching') return 'open'
  if (status === 'matched' || status === 'enroute' || status === 'arrived' || status === 'washing')
    return 'active'
  return 'done'
}

/* Root panel: every booking across companies (GET /v1/booking/all, ROOT
 * only). Each row opens the request detail to assign an online washer. */
export function RequestsPage() {
  return <AuthGate surface="team">{() => <RequestsList />}</AuthGate>
}

function RequestsList() {
  const [tab, setTab] = useState<Tab>('all')
  const { data, isLoading, error } = useQuery({
    queryKey: ['all-bookings'],
    queryFn: () => fetchAllBookings({ pageSize: 100 }),
    refetchInterval: 15000,
  })
  const items: BookingRes[] = data?.items ?? []
  const list = tab === 'all' ? items : items.filter((b) => tabOf(b.status) === tab)

  return (
    <Page
      title="Requests"
      sub="Every customer booking. Open one to assign an online washer."
      actions={
        <Btn kind="sm line" to="t-washers">
          Washers
        </Btn>
      }
    >
      <Seg
        options={[
          ['all', 'All'],
          ['open', 'Needs washer'],
          ['active', 'Active'],
          ['done', 'Finished'],
        ]}
        value={tab}
        onChange={(v) => setTab(v as Tab)}
      />
      {isLoading ? (
        <p className="muted">Loading requests…</p>
      ) : error ? (
        <Empty title="Could not load requests" sub="Check the connection and try again." />
      ) : list.length ? (
        <div className="stack" style={cssVars({ '--g': '10px' })}>
          {list.map((b) => (
            <AppLink key={b.id} to={`t-req-${b.id}`} className="card tap row">
              <span className="grow">
                <b style={{ display: 'block' }}>
                  #{b.id} · {bookingTitle(b)}
                </b>
                <span className="muted small">
                  {b.customerCompany?.name || `Customer company #${b.customerCompanyId}`} ·{' '}
                  {scheduleLabel(b)}
                </span>
                <span className="muted small">
                  {b.vehicleDescription} ({sizeLabel(b.size)}) ·{' '}
                  {b.washerCompany ? `Washer: ${b.washerCompany.name}` : 'No washer yet'}
                </span>
              </span>
              <span className="stack" style={cssVars({ '--g': '4px', alignItems: 'flex-end' })}>
                <b className="num">{priceLabel(b)}</b>
                <Status r={{ status: b.status }} ops />
              </span>
            </AppLink>
          ))}
        </div>
      ) : (
        <Empty icon={Inbox} title="No requests yet" sub="New customer bookings show up here." />
      )}
    </Page>
  )
}
