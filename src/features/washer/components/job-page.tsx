import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera } from 'lucide-react'
import { useRef, useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Empty, KV, Section, Status } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { fetchBooking, updateBookingStatus } from '@/features/booking/booking.api'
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
import { Tracker } from '@/features/booking/components/tracker'
import { uploadImage } from '@/features/images/images.api'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'

/* Maximum before photos and (separately) after photos per booking. */
const MAX_PHOTOS = 20

/* One washer job: the wash flow (enroute → arrived → washing → done), with
 * multi-select before photos (max 20) required before starting and after
 * photos (max 20) required before finishing (PUT /v1/booking/:id/status,
 * POST /v1/image). */
export function JobPage({ id }: { id: number }) {
  return <AuthGate surface="washer">{() => <JobDetail id={id} />}</AuthGate>
}

function JobDetail({ id }: { id: number }) {
  const queryClient = useQueryClient()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState<{
    type: 'before' | 'after'
    done: number
    total: number
  } | null>(null)
  const beforeInput = useRef<HTMLInputElement>(null)
  const afterInput = useRef<HTMLInputElement>(null)

  const {
    data: b,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => fetchBooking(id),
    refetchInterval: 15000,
  })

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['booking', id] })
    await queryClient.invalidateQueries({ queryKey: ['washer-jobs'] })
  }

  const advance = async (status: 'enroute' | 'arrived' | 'washing' | 'done') => {
    if (busy) return
    setBusy(true)
    setErr('')
    try {
      await updateBookingStatus(id, status)
      await refresh()
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not update the job.')
    } finally {
      setBusy(false)
    }
  }

  const upload = async (files: FileList | null, type: 'before' | 'after') => {
    if (!files || files.length === 0 || uploading) return
    setErr('')
    const current = (b?.images ?? []).filter((i) => i.type === type).length
    const remaining = MAX_PHOTOS - current
    if (remaining <= 0) {
      setErr(`At most ${MAX_PHOTOS} ${type} photos are allowed per booking.`)
      if (beforeInput.current) beforeInput.current.value = ''
      if (afterInput.current) afterInput.current.value = ''
      return
    }
    const selected = Array.from(files)
    const batch = selected.slice(0, remaining)
    if (selected.length > remaining) {
      setErr(
        `You can add ${remaining} more ${type} photo${remaining === 1 ? '' : 's'} (limit ${MAX_PHOTOS}); only the first ${batch.length} were uploaded.`,
      )
    }
    try {
      for (let i = 0; i < batch.length; i++) {
        setUploading({ type, done: i, total: batch.length })
        await uploadImage(batch[i], type, id)
      }
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not upload the photo.')
    } finally {
      setUploading(null)
      if (beforeInput.current) beforeInput.current.value = ''
      if (afterInput.current) afterInput.current.value = ''
      await refresh()
    }
  }

  if (isLoading) {
    return (
      <Page back="w-jobs" title="Job">
        <p className="muted">Loading…</p>
      </Page>
    )
  }
  if (error || !b) {
    return (
      <Page back="w-jobs" title="Job">
        <Empty title="Job not found" sub="It may belong to another washer company.">
          <Btn to="w-jobs">My jobs</Btn>
        </Empty>
      </Page>
    )
  }

  const beforeCount = (b.images ?? []).filter((i) => i.type === 'before').length
  const afterCount = (b.images ?? []).filter((i) => i.type === 'after').length

  return (
    <Page
      back="w-jobs"
      title={bookingTitle(b)}
      sub={`${scheduleLabel(b)} · ${b.addressLine1}${b.addressCity ? `, ${b.addressCity}` : ''}`}
      actions={<Status r={{ status: b.status }} />}
    >
      {b.status !== 'cancelled' && <Tracker status={b.status} />}

      {b.status === 'cancelled' && (
        <div className="card stack" style={cssVars({ '--g': '4px' })}>
          <b>This job was cancelled</b>
          {b.cancelReason && <span className="small muted">{b.cancelReason}</span>}
        </div>
      )}

      <Section title="Job details">
        <div className="card">
          <KV
            rows={[
              ['Customer', b.customerCompany?.name],
              [
                'Car',
                `${b.vehicleDescription} (${sizeLabel(b.size)})${b.vehiclePlate ? ` · ${b.vehiclePlate}` : ''}`,
              ],
              ['Special care', b.vehicleSpecialCare ? 'Yes' : undefined],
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
                  .map((i) => i.name)
                  .join(', '),
              ],
              [
                'Add-ons',
                (b.items ?? [])
                  .filter((i) => i.kind === 'addon')
                  .map((i) => i.name)
                  .join(', '),
              ],
              ['Note', b.note],
              [
                'You earn',
                typeof b.washerPayoutCents === 'number'
                  ? formatCents(b.washerPayoutCents)
                  : undefined,
              ],
              ['Customer pays', priceLabel(b)],
              ['Payment', paymentStatusLabel(b.paymentStatus)],
            ]}
          />
        </div>
      </Section>

      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}

      {b.status === 'matched' && (
        <Btn kind="cta" disabled={busy} onClick={() => void advance('enroute')}>
          {busy ? 'Updating…' : 'Head there (on the way)'}
        </Btn>
      )}
      {b.status === 'enroute' && (
        <Btn kind="cta" disabled={busy} onClick={() => void advance('arrived')}>
          {busy ? 'Updating…' : 'I’ve arrived'}
        </Btn>
      )}

      {(b.status === 'arrived' || b.status === 'washing') && (
        <Section
          title={b.status === 'arrived' ? 'Before photos' : 'After photos'}
          sub={
            b.status === 'arrived'
              ? `Take at least one before photo (up to ${MAX_PHOTOS}), then start the wash.`
              : `Take at least one after photo (up to ${MAX_PHOTOS}), then finish the wash.`
          }
        >
          <div className="row wrap" style={cssVars({ '--g': '8px' })}>
            <input
              ref={beforeInput}
              id="job-before-file"
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => void upload(e.target.files, 'before')}
            />
            <input
              ref={afterInput}
              id="job-after-file"
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => void upload(e.target.files, 'after')}
            />
            {b.status === 'arrived' ? (
              <Btn
                kind="line sm"
                icon={Camera}
                disabled={uploading !== null || beforeCount >= MAX_PHOTOS}
                onClick={() => beforeInput.current?.click()}
              >
                {uploading?.type === 'before'
                  ? uploading.total > 1
                    ? `Uploading ${uploading.done + 1}/${uploading.total}…`
                    : 'Uploading…'
                  : 'Add before photos'}
              </Btn>
            ) : (
              <Btn
                kind="line sm"
                icon={Camera}
                disabled={uploading !== null || afterCount >= MAX_PHOTOS}
                onClick={() => afterInput.current?.click()}
              >
                {uploading?.type === 'after'
                  ? uploading.total > 1
                    ? `Uploading ${uploading.done + 1}/${uploading.total}…`
                    : 'Uploading…'
                  : 'Add after photos'}
              </Btn>
            )}
            <span className="muted small">
              {b.status === 'arrived'
                ? `${beforeCount} / ${MAX_PHOTOS} before photos`
                : `${afterCount} / ${MAX_PHOTOS} after photos`}
            </span>
          </div>
          {b.status === 'arrived' && beforeCount >= MAX_PHOTOS && (
            <span className="muted small">Photo limit reached ({MAX_PHOTOS}).</span>
          )}
          {b.status === 'washing' && afterCount >= MAX_PHOTOS && (
            <span className="muted small">Photo limit reached ({MAX_PHOTOS}).</span>
          )}
          {b.status === 'arrived' && (
            <Btn
              kind="cta"
              disabled={busy || beforeCount === 0}
              onClick={() => void advance('washing')}
            >
              {busy ? 'Updating…' : 'Start the wash'}
            </Btn>
          )}
          {b.status === 'arrived' && beforeCount === 0 && (
            <span className="muted small">Add at least one before photo to start.</span>
          )}
          {b.status === 'washing' && (
            <Btn
              kind="cta"
              disabled={busy || afterCount === 0}
              onClick={() => void advance('done')}
            >
              {busy ? 'Updating…' : 'Finish the wash'}
            </Btn>
          )}
          {b.status === 'washing' && afterCount === 0 && (
            <span className="muted small">Add at least one after photo to finish.</span>
          )}
        </Section>
      )}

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
