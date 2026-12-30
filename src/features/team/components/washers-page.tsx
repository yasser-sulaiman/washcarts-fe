import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Badge, Empty, Field, Input } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { searchCompanies } from '@/features/account/account.api'
import { formatCents } from '@/features/booking/booking.utils'
import {
  fetchCompanyServicePrices,
  setCompanyServicePrices,
} from '@/features/services/services.api'
import type {
  CompanyServicePriceRes,
  SetCompanyServicePriceItem,
} from '@/features/services/services.types'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'

/* Root panel: the washer companies in the database (GET /v1/company —
 * type INDIVIDUAL_WASHER, ROOT only). Only online washers with a Stripe
 * account and configured prices can be assigned. Each washer's prices per
 * catalog item and vehicle size are managed here (root-only for now). */
export function WashersPage() {
  return <AuthGate surface="team">{() => <WashersList />}</AuthGate>
}

function WashersList() {
  const [editId, setEditId] = useState<number | null>(null)
  const { data, isLoading, error } = useQuery({
    queryKey: ['companies', 'washers'],
    queryFn: () => searchCompanies({ type: 'INDIVIDUAL_WASHER', pageSize: 100 }),
  })
  const items = data?.items ?? []

  return (
    <Page
      title="Washers"
      sub="Washer companies in the database. Offline washers, washers without a Stripe account or without prices cannot be assigned."
    >
      {isLoading ? (
        <p className="muted">Loading washers…</p>
      ) : error ? (
        <Empty title="Could not load washers" sub="Check the connection and try again." />
      ) : items.length ? (
        <div className="stack" style={cssVars({ '--g': '10px' })}>
          {items.map((w) => (
            <div key={w.id} className="stack" style={cssVars({ '--g': '6px' })}>
              <div className="card row">
                <span className="grow">
                  <b style={{ display: 'block' }}>{w.name}</b>
                  <span className="muted small">
                    #{w.id} · {w.kind ? w.kind.replace(/_/g, ' ') : 'washer'} · level {w.level ?? 1}
                    {typeof w.rating === 'number' ? ` · ★ ${w.rating.toFixed(1)}` : ''}
                    {typeof w.jobsCompleted === 'number' ? ` · ${w.jobsCompleted} jobs` : ''}
                  </span>
                  {w.areas && w.areas.length > 0 && (
                    <span className="muted small">Areas: {w.areas.join(', ')}</span>
                  )}
                  <span className="muted small">
                    Stripe payouts: {w.stripeAccount ? w.stripeAccount : 'not connected'}
                  </span>
                </span>
                <span className="stack" style={cssVars({ '--g': '6px', alignItems: 'flex-end' })}>
                  {w.online ? <Badge tone="ok">Online</Badge> : <Badge>Offline</Badge>}
                  <button
                    type="button"
                    className="btn sm line"
                    onClick={() => setEditId((cur) => (cur === w.id ? null : w.id))}
                  >
                    {editId === w.id ? 'Close prices' : 'Prices'}
                  </button>
                </span>
              </div>
              {editId === w.id && <WasherPricesEditor companyId={w.id} />}
            </div>
          ))}
        </div>
      ) : (
        <Empty
          icon={Users}
          title="No washers yet"
          sub="Add a washer company to the database with docs/sql/6_seed_washer_example.sql."
        />
      )}
    </Page>
  )
}

function centsToInput(cents?: number): string {
  if (cents === undefined) return ''
  return (cents / 100).toFixed(2)
}

function inputToCents(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return Number.NaN
  return Math.round(Number(trimmed) * 100)
}

/* Root-only editor for a washer company's prices: one row per catalog item
 * (service or add-on) with sedan / SUV / large amounts in dollars. Every price
 * must be positive and not above the matching customer catalog price (the
 * backend enforces this too). */
function WasherPricesEditor({ companyId }: { companyId: number }) {
  const queryClient = useQueryClient()
  const { data, isLoading, error } = useQuery({
    queryKey: ['washers', 'prices', companyId],
    queryFn: () => fetchCompanyServicePrices(companyId),
  })

  if (isLoading) return <p className="muted small">Loading prices…</p>
  if (error || !data) {
    return (
      <span className="err" role="alert">
        {extractApiErrorMessage(error) || 'Could not load this washer’s prices.'}
      </span>
    )
  }
  return (
    <PricesForm
      key={companyId}
      companyId={companyId}
      rows={data}
      onSaved={() => {
        void queryClient.invalidateQueries({ queryKey: ['washers', 'prices', companyId] })
      }}
    />
  )
}

function PricesForm({
  companyId,
  rows,
  onSaved,
}: {
  companyId: number
  rows: CompanyServicePriceRes[]
  onSaved: () => void
}) {
  const initial = () => {
    const map: Record<string, string> = {}
    for (const row of rows) {
      map[`${row.serviceId}:sedan`] = centsToInput(row.priceSedanCents)
      map[`${row.serviceId}:suv`] = centsToInput(row.priceSuvCents)
      map[`${row.serviceId}:large`] = centsToInput(row.priceLargeCents)
    }
    return map
  }
  const [values, setValues] = useState<Record<string, string>>(initial)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const setVal = (serviceId: number, size: string, v: string) =>
    setValues((cur) => ({ ...cur, [`${serviceId}:${size}`]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const items: SetCompanyServicePriceItem[] = []
    for (const row of rows) {
      const sedanStr = values[`${row.serviceId}:sedan`] || ''
      const suvStr = values[`${row.serviceId}:suv`] || ''
      const largeStr = values[`${row.serviceId}:large`] || ''
      if (!sedanStr.trim() && !suvStr.trim() && !largeStr.trim()) continue // not priced yet
      const sedan = inputToCents(sedanStr)
      const suv = inputToCents(suvStr)
      const large = inputToCents(largeStr)
      if (
        !Number.isFinite(sedan) ||
        !Number.isFinite(suv) ||
        !Number.isFinite(large) ||
        sedan <= 0 ||
        suv <= 0 ||
        large <= 0
      ) {
        setErr(
          `Enter positive amounts for all three vehicle sizes of ${row.name}, or leave the row empty.`,
        )
        return
      }
      if (
        sedan > row.catalogPriceSedanCents ||
        suv > row.catalogPriceSuvCents ||
        large > row.catalogPriceLargeCents
      ) {
        setErr(
          `${row.name}: the washer price cannot be higher than the customer price (${formatCents(row.catalogPriceSedanCents)} / ${formatCents(row.catalogPriceSuvCents)} / ${formatCents(row.catalogPriceLargeCents)}).`,
        )
        return
      }
      items.push({
        serviceId: row.serviceId,
        priceSedanCents: sedan,
        priceSuvCents: suv,
        priceLargeCents: large,
      })
    }
    if (!items.length) {
      setErr('Enter at least one item price.')
      return
    }
    setBusy(true)
    setErr('')
    setMsg('')
    try {
      await setCompanyServicePrices(companyId, items)
      setMsg('Prices saved.')
      onSaved()
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not save the prices.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '12px' })} onSubmit={submit}>
      <span className="eyebrow">
        Washer prices per item and vehicle size (customer pays the catalog price)
      </span>
      {rows.map((row) => (
        <div key={row.serviceId} className="stack" style={cssVars({ '--g': '6px' })}>
          <span className="small">
            <b>{row.name}</b>
            {row.kind === 'addon' ? ' (add-on)' : ''}{' '}
            <span className="muted xs">
              max {formatCents(row.catalogPriceSedanCents)} /{' '}
              {formatCents(row.catalogPriceSuvCents)} / {formatCents(row.catalogPriceLargeCents)}
            </span>
          </span>
          <div className="fgrid">
            <Field label="Sedan $">
              <Input
                id={`price-${row.serviceId}-sedan`}
                type="number"
                step="0.01"
                min="0"
                placeholder={centsToInput(row.catalogPriceSedanCents)}
                value={values[`${row.serviceId}:sedan`] || ''}
                onChange={(e) => setVal(row.serviceId, 'sedan', e.target.value)}
              />
            </Field>
            <Field label="SUV $">
              <Input
                id={`price-${row.serviceId}-suv`}
                type="number"
                step="0.01"
                min="0"
                placeholder={centsToInput(row.catalogPriceSuvCents)}
                value={values[`${row.serviceId}:suv`] || ''}
                onChange={(e) => setVal(row.serviceId, 'suv', e.target.value)}
              />
            </Field>
            <Field label="Large $">
              <Input
                id={`price-${row.serviceId}-large`}
                type="number"
                step="0.01"
                min="0"
                placeholder={centsToInput(row.catalogPriceLargeCents)}
                value={values[`${row.serviceId}:large`] || ''}
                onChange={(e) => setVal(row.serviceId, 'large', e.target.value)}
              />
            </Field>
          </div>
        </div>
      ))}
      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}
      {msg && <span className="small">{msg}</span>}
      <button type="submit" className="btn cta" disabled={busy}>
        {busy ? 'Saving…' : 'Save prices'}
      </button>
    </form>
  )
}
