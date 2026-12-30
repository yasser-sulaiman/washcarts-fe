import { useQuery } from '@tanstack/react-query'
import { Briefcase } from 'lucide-react'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Empty, Seg, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { fetchWasherJobs } from '@/features/booking/booking.api'
import type { BookingRes, BookingStatus } from '@/features/booking/booking.types'
import {
  bookingTitle,
  priceLabel,
  scheduleLabel,
  sizeLabel,
} from '@/features/booking/booking.utils'
import { AppLink } from '@/lib/router'
import { cssVars } from '@/lib/style'

type Tab = 'active' | 'completed'

function tabOf(status: BookingStatus): Tab {
  return status === 'done' || status === 'paid' || status === 'cancelled' ? 'completed' : 'active'
}

/* The washer company's assigned jobs (GET /v1/booking/jobs). */
export function JobsPage() {
  return <AuthGate surface="washer">{() => <JobsList />}</AuthGate>
}

function JobsList() {
  const [tab, setTab] = useState<Tab>('active')
  const { data, isLoading, error } = useQuery({
    queryKey: ['washer-jobs'],
    queryFn: () => fetchWasherJobs({ pageSize: 100 }),
    refetchInterval: 15000,
  })
  const items: BookingRes[] = data?.items ?? []
  const list = items.filter((b) => tabOf(b.status) === tab)

  return (
    <Page
      title="My jobs"
      sub="Washes assigned to your company."
      actions={
        <span className="btn sm ghost" aria-hidden="true">
          Washer panel
        </span>
      }
    >
      <Seg
        options={[
          ['active', 'Active'],
          ['completed', 'Completed'],
        ]}
        value={tab}
        onChange={(v) => setTab(v as Tab)}
      />
      {isLoading ? (
        <p className="muted">Loading your jobs…</p>
      ) : error ? (
        <Empty title="Could not load your jobs" sub="Check the connection and try again." />
      ) : list.length ? (
        <div className="stack" style={cssVars({ '--g': '10px' })}>
          {list.map((b) => (
            <AppLink key={b.id} to={`w-job-${b.id}`} className="card tap row">
              <span className="grow">
                <b style={{ display: 'block' }}>{bookingTitle(b)}</b>
                <span className="muted small">
                  {scheduleLabel(b)} · {b.vehicleDescription} ({sizeLabel(b.size)})
                </span>
                <span className="muted small">
                  {b.addressLine1}
                  {b.addressCity ? `, ${b.addressCity}` : ''}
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
          icon={Briefcase}
          title={tab === 'active' ? 'No active jobs' : 'No completed jobs yet'}
          sub="The team assigns washes to your company; they show up here."
        />
      )}
    </Page>
  )
}
