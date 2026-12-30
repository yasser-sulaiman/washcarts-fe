import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Field, Input, Seg, Switch } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import type { AddressDto, UserRes, VehicleDto } from '@/features/auth/auth.types'
import { createAddress, createVehicle, fetchProfile } from '@/features/account/account.api'
import { StripePaymentBox } from '@/features/payment/components/stripe-payment-box'
import { fetchServices } from '@/features/services/services.api'
import type { ServiceRes } from '@/features/services/services.types'
import { catalogPriceForSize } from '@/features/services/services.utils'
import { extractApiErrorMessage } from '@/lib/axios'
import { go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { createBooking } from '../booking.api'
import type { BookingRes } from '../booking.types'
import { buildWindow, formatCents, priceLabel, scheduleLabel, sizeLabel } from '../booking.utils'

const WINDOWS = ['08:00-10:00', '10:00-12:00', '12:00-14:00', '14:00-16:00', '16:00-18:00']

function tomorrow(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** The backend accepts at most 7 days ahead of its UTC "today" (the Stripe
 * card hold lasts 7 days); use the same UTC date so timezone boundaries don't
 * offer a day the backend rejects. */
function maxDate(): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + 7)
  return d.toISOString().slice(0, 10)
}

function toggleId(list: number[], id: number): number[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

/* Booking a wash against POST /v1/booking: pick the car and the place (from
 * the user's profile; a new car/place can always be added inline), one or more
 * catalog services and optional add-ons (GET /v1/service — prices per vehicle
 * size, card fee included), condition and the day/window. */
export function BookPage() {
  return <AuthGate surface="customer">{() => <BookForm />}</AuthGate>
}

function BookForm() {
  const queryClient = useQueryClient()
  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: () => fetchProfile(),
  })
  const profile = profileQuery.data
  const servicesQuery = useQuery({
    queryKey: ['services'],
    queryFn: () => fetchServices(),
    staleTime: 5 * 60_000,
  })
  const catalog: ServiceRes[] = servicesQuery.data?.items ?? []
  const services = catalog.filter((s) => s.kind === 'service')
  const addons = catalog.filter((s) => s.kind === 'addon')

  const [vehicleId, setVehicleId] = useState('')
  const [addressId, setAddressId] = useState('')
  const [addingVehicle, setAddingVehicle] = useState(false)
  const [addingAddress, setAddingAddress] = useState(false)
  const [serviceIds, setServiceIds] = useState<number[]>([])
  const [addonIds, setAddonIds] = useState<number[]>([])
  const [condition, setCondition] = useState('Light dust, just needs a refresh')
  const [date, setDate] = useState(tomorrow())
  const [window, setWindow] = useState(WINDOWS[1])
  const [flexible, setFlexible] = useState(false)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [created, setCreated] = useState<BookingRes | null>(null)

  const vehicles: VehicleDto[] = profile?.vehicles ?? []
  const addresses: AddressDto[] = profile?.addresses ?? []
  /* default to the first car/place until the user picks another one */
  const pickedVehicleId = vehicleId || (vehicles[0] ? String(vehicles[0].id) : '')
  const pickedAddressId = addressId || (addresses[0] ? String(addresses[0].id) : '')
  const vehicle = vehicles.find((v) => String(v.id) === pickedVehicleId)
  const vehicleSize = vehicle?.size ?? 'sedan'

  const selectedItems = catalog.filter((s) => serviceIds.includes(s.id) || addonIds.includes(s.id))
  const totalCents = selectedItems.reduce(
    (sum, item) => sum + catalogPriceForSize(item, vehicleSize),
    0,
  )

  const submit = async () => {
    if (busy) return
    if (!serviceIds.length) {
      setErr('Pick at least one service.')
      return
    }
    if (!pickedVehicleId || !pickedAddressId) {
      setErr('Pick a car and an address.')
      return
    }
    if (condition.trim().length < 2) {
      setErr('Tell us how dirty the car is.')
      return
    }
    let windowStart: string | undefined
    let windowEnd: string | undefined
    if (!flexible) {
      const win = buildWindow(date, window)
      if (!win) {
        setErr('Pick a valid time window.')
        return
      }
      windowStart = win.windowStart
      windowEnd = win.windowEnd
    }
    setBusy(true)
    setErr('')
    try {
      const booking = await createBooking({
        vehicleId: Number(pickedVehicleId),
        addressId: Number(pickedAddressId),
        serviceIds,
        addonIds: addonIds.length ? addonIds : undefined,
        condition: condition.trim(),
        scheduledDate: date,
        windowStart,
        windowEnd,
        flexible,
        note: note.trim() || undefined,
      })
      await queryClient.invalidateQueries({ queryKey: ['bookings'] })
      if (booking.payment?.clientSecret) {
        // Keep the user here for the Stripe card step (hold the amount now).
        setCreated(booking)
        return
      }
      go(`wash-${booking.id}`)
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not create the booking.')
    } finally {
      setBusy(false)
    }
  }

  if (created) {
    return (
      <Page
        title="Add your card"
        sub="Your booking is saved. Hold the amount now and pay only after the wash is done."
        back="washes"
      >
        <div className="card stack" style={cssVars({ '--g': '6px' })}>
          <span className="eyebrow">Your booking</span>
          {(created.items ?? []).map((it) => (
            <div key={it.id} className="row between">
              <span>
                {it.name}
                {it.kind === 'addon' ? ' (add-on)' : ''}
              </span>
              <b className="num">{formatCents(it.customerPriceCents)}</b>
            </div>
          ))}
          <div className="row between">
            <b>Total</b>
            <b className="num">{priceLabel(created)}</b>
          </div>
          <span className="muted small">
            {scheduleLabel(created)} · {created.vehicleDescription}
          </span>
          <span className="muted small">
            {created.addressLine1}
            {created.addressCity ? `, ${created.addressCity}` : ''}
          </span>
        </div>
        {created.payment?.clientSecret && (
          <StripePaymentBox
            bookingId={created.id}
            clientSecret={created.payment.clientSecret}
            amountCents={created.payment.amount}
            submitLabel={`Hold ${priceLabel(created)} and confirm`}
            onConfirmed={() => {
              void queryClient.invalidateQueries({ queryKey: ['bookings'] })
              go(`wash-${created.id}`)
            }}
            onSkip={() => go(`wash-${created.id}`)}
            skipLabel="Pay later from the wash page"
          />
        )}
      </Page>
    )
  }

  return (
    <Page
      title="Book a wash"
      sub="Pick your car, where it is parked, the services and a time. Prices include the card fee."
      back="washes"
    >
      {profileQuery.isLoading ? (
        <p className="muted">Loading your profile…</p>
      ) : (
        <div className="stack" style={cssVars({ '--g': '14px' })}>
          <div className="stack" style={cssVars({ '--g': '6px' })}>
            <span className="eyebrow">Your car</span>
            {vehicles.length ? (
              <div className="stack" style={cssVars({ '--g': '6px' })}>
                {vehicles.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={'card tap row' + (String(v.id) === pickedVehicleId ? ' sel' : '')}
                    onClick={() => setVehicleId(String(v.id))}
                  >
                    <span className="grow">
                      <b style={{ display: 'block' }}>{v.description}</b>
                      <span className="muted small">
                        {sizeLabel(v.size)}
                        {v.plate ? ` · ${v.plate}` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {addingVehicle || !vehicles.length ? (
              <AddVehicle
                isFirst={!vehicles.length}
                onCancel={vehicles.length ? () => setAddingVehicle(false) : undefined}
                onAdded={(v) => {
                  setVehicleId(String(v.id))
                  setAddingVehicle(false)
                }}
              />
            ) : (
              <div>
                <Btn kind="ghost sm" onClick={() => setAddingVehicle(true)}>
                  + Add a new car
                </Btn>
              </div>
            )}
          </div>

          <div className="stack" style={cssVars({ '--g': '6px' })}>
            <span className="eyebrow">Where it is parked</span>
            {addresses.length ? (
              <div className="stack" style={cssVars({ '--g': '6px' })}>
                {addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={'card tap row' + (String(a.id) === pickedAddressId ? ' sel' : '')}
                    onClick={() => setAddressId(String(a.id))}
                  >
                    <span className="grow">
                      <b style={{ display: 'block' }}>{a.title}</b>
                      <span className="muted small">
                        {a.line1}
                        {a.city ? `, ${a.city}` : ''}
                        {a.zip ? ` ${a.zip}` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {addingAddress || !addresses.length ? (
              <AddAddress
                isFirst={!addresses.length}
                onCancel={addresses.length ? () => setAddingAddress(false) : undefined}
                onAdded={(a) => {
                  setAddressId(String(a.id))
                  setAddingAddress(false)
                }}
              />
            ) : (
              <div>
                <Btn kind="ghost sm" onClick={() => setAddingAddress(true)}>
                  + Add a new place
                </Btn>
              </div>
            )}
          </div>

          {servicesQuery.isLoading ? (
            <p className="muted">Loading services…</p>
          ) : servicesQuery.error ? (
            <span className="err" role="alert">
              Could not load the services. Check the connection and try again.
            </span>
          ) : catalog.length === 0 ? (
            <span className="muted small">
              No services are available yet. Run <code>backend/docs/sql/3_seed_services.sql</code>{' '}
              to add the catalog.
            </span>
          ) : (
            <>
              <div className="stack" style={cssVars({ '--g': '6px' })}>
                <span className="eyebrow">Choose your services (one or more)</span>
                <div className="stack" style={cssVars({ '--g': '6px' })}>
                  {services.map((svc) => {
                    const selected = serviceIds.includes(svc.id)
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        className={'card tap row' + (selected ? ' sel' : '')}
                        onClick={() => setServiceIds((cur) => toggleId(cur, svc.id))}
                      >
                        <span className="grow">
                          <b style={{ display: 'block' }}>{svc.name}</b>
                          {svc.description && (
                            <span className="muted small" style={{ display: 'block' }}>
                              {svc.description}
                            </span>
                          )}
                          <span className="muted xs">for {sizeLabel(vehicleSize)}</span>
                        </span>
                        <b className="num">{formatCents(catalogPriceForSize(svc, vehicleSize))}</b>
                      </button>
                    )
                  })}
                </div>
              </div>

              {addons.length > 0 && (
                <div className="stack" style={cssVars({ '--g': '6px' })}>
                  <span className="eyebrow">Add-ons (optional)</span>
                  <div className="stack" style={cssVars({ '--g': '6px' })}>
                    {addons.map((ad) => {
                      const selected = addonIds.includes(ad.id)
                      return (
                        <button
                          key={ad.id}
                          type="button"
                          className={'card tap row' + (selected ? ' sel' : '')}
                          onClick={() => setAddonIds((cur) => toggleId(cur, ad.id))}
                        >
                          <span className="grow">
                            <b style={{ display: 'block' }}>{ad.name}</b>
                            {ad.description && (
                              <span className="muted small" style={{ display: 'block' }}>
                                {ad.description}
                              </span>
                            )}
                            <span className="muted xs">for {sizeLabel(vehicleSize)}</span>
                          </span>
                          <b className="num">{formatCents(catalogPriceForSize(ad, vehicleSize))}</b>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          <Field label="How dirty is the car?">
            <Input
              id="bk-condition"
              placeholder="Light dust, just needs a refresh"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            />
          </Field>

          <div className="fgrid">
            <Field label="Day">
              <Input
                id="bk-date"
                type="date"
                min={today()}
                max={maxDate()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            {!flexible && (
              <Field label="Time window">
                <select
                  id="bk-window"
                  className="input"
                  value={window}
                  onChange={(e) => setWindow(e.target.value)}
                >
                  {WINDOWS.map((w) => (
                    <option key={w} value={w}>
                      {w.replace('-', '–')}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>

          <label className="row" style={cssVars({ '--g': '10px' })}>
            <Switch on={flexible} onChange={setFlexible} label="Flexible time" />
            <span className="small">Any time that day (the washer picks the time)</span>
          </label>

          <Field label="Access note (optional)">
            <Input
              id="bk-note"
              placeholder="Gate code, parking spot"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>

          <div className="card row between">
            <span className="grow">
              <b>
                {selectedItems.length
                  ? selectedItems.map((i) => i.name).join(' + ')
                  : 'No services selected'}
              </b>
              <span className="muted small" style={{ display: 'block' }}>
                {vehicle
                  ? `${vehicle.description} · ${sizeLabel(vehicle.size)}`
                  : 'No car selected'}{' '}
                · card fee included
              </span>
            </span>
            <b className="num">{formatCents(totalCents)}</b>
          </div>

          {err && (
            <span className="err" role="alert">
              {err}
            </span>
          )}
          <button
            type="button"
            className="btn cta block"
            disabled={!serviceIds.length || !vehicles.length || !addresses.length || busy}
            onClick={submit}
          >
            {busy ? 'Booking…' : `Book for ${formatCents(totalCents)}`}
          </button>
        </div>
      )}
    </Page>
  )
}

function AddVehicle({
  isFirst,
  onAdded,
  onCancel,
}: {
  isFirst: boolean
  onAdded: (v: VehicleDto) => void
  onCancel?: () => void
}) {
  const queryClient = useQueryClient()
  const [desc, setDesc] = useState('')
  const [size, setSize] = useState<'sedan' | 'suv' | 'large_suv_or_truck'>('sedan')
  const [plate, setPlate] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (desc.trim().length < 2 || busy) return
    setBusy(true)
    setErr('')
    try {
      const v = await createVehicle({
        description: desc.trim(),
        size,
        plate: plate.trim() || undefined,
      })
      queryClient.setQueryData<UserRes>(['profile'], (cur) =>
        cur ? { ...cur, vehicles: [...(cur.vehicles ?? []), v] } : cur,
      )
      onAdded(v)
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not save the car.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '8px' })} onSubmit={submit}>
      <span className="small muted">
        {isFirst
          ? 'No car on your profile yet. Add your first car:'
          : 'Add another car for this wash:'}
      </span>
      <Field label="Make, model and color">
        <Input
          id="bk-car"
          placeholder="White Tesla Model Y"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
      </Field>
      <Field label="Vehicle type">
        <Seg
          block
          options={[
            ['sedan', 'Sedan'],
            ['suv', 'SUV'],
            ['large_suv_or_truck', 'Large'],
          ]}
          value={size}
          onChange={(v) => setSize(v as typeof size)}
        />
      </Field>
      <Field label="License plate (optional)">
        <Input
          id="bk-plate"
          value={plate}
          onChange={(e) => setPlate(e.target.value.toUpperCase())}
        />
      </Field>
      {err && <span className="err">{err}</span>}
      <div className="row wrap" style={cssVars({ '--g': '8px' })}>
        <button type="submit" className="btn sm" disabled={desc.trim().length < 2 || busy}>
          {busy ? 'Saving…' : 'Save car'}
        </button>
        {onCancel && (
          <Btn kind="ghost sm" onClick={onCancel}>
            Cancel
          </Btn>
        )}
      </div>
    </form>
  )
}

function AddAddress({
  isFirst,
  onAdded,
  onCancel,
}: {
  isFirst: boolean
  onAdded: (a: AddressDto) => void
  onCancel?: () => void
}) {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('Home')
  const [line1, setLine1] = useState('')
  const [city, setCity] = useState('Palo Alto')
  const [zip, setZip] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (line1.trim().length < 3 || busy) return
    setBusy(true)
    setErr('')
    try {
      const a = await createAddress({
        title: title.trim() || 'Home',
        line1: line1.trim(),
        city: city.trim(),
        zip: zip.trim() || undefined,
        permissionConfirmed: true,
      })
      queryClient.setQueryData<UserRes>(['profile'], (cur) =>
        cur ? { ...cur, addresses: [...(cur.addresses ?? []), a] } : cur,
      )
      onAdded(a)
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not save the address.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '8px' })} onSubmit={submit}>
      <span className="small muted">
        {isFirst
          ? 'No address on your profile yet. Add where the car is parked:'
          : 'Add another place for this wash:'}
      </span>
      <Field label="Label">
        <Input id="bk-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Street address">
        <Input
          id="bk-line1"
          placeholder="250 University Ave"
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
        />
      </Field>
      <div className="fgrid">
        <Field label="City">
          <Input id="bk-city" value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field label="ZIP">
          <Input id="bk-zip" value={zip} onChange={(e) => setZip(e.target.value)} />
        </Field>
      </div>
      {err && <span className="err">{err}</span>}
      <div className="row wrap" style={cssVars({ '--g': '8px' })}>
        <button type="submit" className="btn sm" disabled={line1.trim().length < 3 || busy}>
          {busy ? 'Saving…' : 'Save address'}
        </button>
        {onCancel && (
          <Btn kind="ghost sm" onClick={onCancel}>
            Cancel
          </Btn>
        )}
      </div>
    </form>
  )
}
