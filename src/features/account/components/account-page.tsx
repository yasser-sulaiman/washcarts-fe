import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, LogOut, MapPin, Pencil, Trash2, Truck } from 'lucide-react'
import { useRef, useState } from 'react'
import { Page } from '@/components/layout/page'
import { Btn, Field, Input, KV, Section, Seg } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { signOut } from '@/features/auth/auth.api'
import type { AddressDto, VehicleDto } from '@/features/auth/auth.types'
import { uploadImage } from '@/features/images/images.api'
import { extractApiErrorMessage } from '@/lib/axios'
import { go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { profileRouteOf, useSessionStore } from '@/store/session.store'
import {
  createAddress,
  createVehicle,
  deleteAddress,
  deleteVehicle,
  fetchProfile,
  updateAddress,
  updateVehicle,
} from '../account.api'

const SIZE_LABEL: Record<string, string> = {
  sedan: 'Sedan',
  suv: 'SUV',
  large_suv_or_truck: 'Large SUV or truck',
}

type VehicleSize = 'sedan' | 'suv' | 'large_suv_or_truck'

function toVehicleSize(size?: string): VehicleSize {
  return size === 'suv' || size === 'large_suv_or_truck' ? size : 'sedan'
}

/* The signed-in user's profile: personal details, profile photo (Cloudinary
 * type "profile"), addresses and cars (GET/POST/PUT/DELETE /v1/address,
 * /v1/vehicle). Cars and places can be added, edited (pen icon) and removed. */
export function AccountPage() {
  return (
    <AuthGate surface="customer" redirectTo={profileRouteOf}>
      {() => <AccountContent />}
    </AuthGate>
  )
}

function AccountContent() {
  const queryClient = useQueryClient()
  const sessionUser = useSessionStore((st) => st.user)
  const [err, setErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const [addingVehicle, setAddingVehicle] = useState(false)
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null)
  const [addingAddress, setAddingAddress] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: () => fetchProfile(),
  })
  const user = profileQuery.data ?? sessionUser
  const addresses = user?.addresses ?? []
  const vehicles = user?.vehicles ?? []

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['profile'] })

  const upload = async (file: File | undefined) => {
    if (!file || uploading) return
    setUploading(true)
    setErr('')
    try {
      const img = await uploadImage(file, 'profile')
      const current = useSessionStore.getState().user
      if (current) useSessionStore.getState().setUser({ ...current, profileImageUri: img.url })
      await refresh()
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not upload the photo.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const removeAddress = async (id: number) => {
    setErr('')
    try {
      await deleteAddress(id)
      if (editingAddressId === id) setEditingAddressId(null)
      await refresh()
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not remove the address.')
    }
  }

  const removeVehicle = async (id: number) => {
    setErr('')
    try {
      await deleteVehicle(id)
      if (editingVehicleId === id) setEditingVehicleId(null)
      await refresh()
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not remove the car.')
    }
  }

  const signOutNow = async () => {
    await signOut()
    go('home')
  }

  if (!user) return <p className="muted">Loading…</p>

  const editingVehicle = vehicles.find((v) => v.id === editingVehicleId)
  const editingAddress = addresses.find((a) => a.id === editingAddressId)

  return (
    <Page
      title="My profile"
      sub="Your details, cars and places."
      actions={
        <Btn kind="sm line" icon={LogOut} onClick={() => void signOutNow()}>
          Sign out
        </Btn>
      }
    >
      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}

      <Section title="Personal details">
        <div className="card row" style={cssVars({ '--g': '12px' })}>
          {user.profileImageUri ? (
            <img
              src={user.profileImageUri}
              alt=""
              style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : null}
          <span className="grow">
            <b style={{ display: 'block' }}>
              {user.name}
              {user.surname ? ` ${user.surname}` : ''}
            </b>
            <span className="muted small">{user.phone}</span>
            {user.email && <span className="muted small"> · {user.email}</span>}
          </span>
          <input
            ref={fileRef}
            id="account-photo"
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => void upload(e.target.files?.[0])}
          />
          <Btn
            kind="line sm"
            icon={Camera}
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? 'Uploading…' : 'Photo'}
          </Btn>
        </div>
        <div className="card">
          <KV
            rows={[
              ['Role', user.role?.name],
              ['Company', user.company ? `${user.company.name} (${user.company.type})` : undefined],
            ]}
          />
        </div>
      </Section>

      <Section title="My cars" sub="The cars you can book a wash for.">
        {vehicles.length > 0 ? (
          <div className="list">
            {vehicles.map((v) => (
              <div key={v.id} className="item">
                <span className="ic">
                  <Truck size={19} />
                </span>
                <span className="grow">
                  <b style={{ display: 'block' }}>{v.description}</b>
                  <span className="muted small">
                    {SIZE_LABEL[v.size] || v.size}
                    {v.plate ? ` · ${v.plate}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn icon"
                  aria-label={`Edit ${v.description}`}
                  onClick={() => {
                    setAddingVehicle(false)
                    setEditingVehicleId((cur) => (cur === v.id ? null : v.id))
                  }}
                >
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  className="btn icon"
                  aria-label={`Remove ${v.description}`}
                  onClick={() => void removeVehicle(v.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <span className="muted small">No cars yet.</span>
        )}
        {editingVehicle && (
          <VehicleForm
            key={editingVehicle.id}
            initial={editingVehicle}
            onDone={() => {
              setEditingVehicleId(null)
              void refresh()
            }}
            onCancel={() => setEditingVehicleId(null)}
          />
        )}
        {addingVehicle ? (
          <VehicleForm
            onDone={() => {
              setAddingVehicle(false)
              void refresh()
            }}
            onCancel={() => setAddingVehicle(false)}
          />
        ) : (
          !editingVehicle && (
            <Btn
              kind="line sm"
              onClick={() => {
                setEditingVehicleId(null)
                setAddingVehicle(true)
              }}
            >
              Add a car
            </Btn>
          )
        )}
      </Section>

      <Section title="My places" sub="Where the car can be washed.">
        {addresses.length > 0 ? (
          <div className="list">
            {addresses.map((a) => (
              <div key={a.id} className="item">
                <span className="ic">
                  <MapPin size={19} />
                </span>
                <span className="grow">
                  <b style={{ display: 'block' }}>{a.title}</b>
                  <span className="muted small">
                    {a.line1}
                    {a.city ? `, ${a.city}` : ''}
                    {a.zip ? ` ${a.zip}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn icon"
                  aria-label={`Edit ${a.title}`}
                  onClick={() => {
                    setAddingAddress(false)
                    setEditingAddressId((cur) => (cur === a.id ? null : a.id))
                  }}
                >
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  className="btn icon"
                  aria-label={`Remove ${a.title}`}
                  onClick={() => void removeAddress(a.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <span className="muted small">No places yet.</span>
        )}
        {editingAddress && (
          <AddressForm
            key={editingAddress.id}
            initial={editingAddress}
            onDone={() => {
              setEditingAddressId(null)
              void refresh()
            }}
            onCancel={() => setEditingAddressId(null)}
          />
        )}
        {addingAddress ? (
          <AddressForm
            onDone={() => {
              setAddingAddress(false)
              void refresh()
            }}
            onCancel={() => setAddingAddress(false)}
          />
        ) : (
          !editingAddress && (
            <Btn
              kind="line sm"
              onClick={() => {
                setEditingAddressId(null)
                setAddingAddress(true)
              }}
            >
              Add a place
            </Btn>
          )
        )}
      </Section>
    </Page>
  )
}

/* Add (no initial) or edit (initial given) a car. */
function VehicleForm({
  initial,
  onDone,
  onCancel,
}: {
  initial?: VehicleDto
  onDone: () => void
  onCancel: () => void
}) {
  const [desc, setDesc] = useState(initial?.description ?? '')
  const [size, setSize] = useState<VehicleSize>(toVehicleSize(initial?.size))
  const [plate, setPlate] = useState(initial?.plate ?? '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const suffix = initial ? String(initial.id) : 'new'

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (desc.trim().length < 2 || busy) return
    setBusy(true)
    setErr('')
    try {
      if (initial) {
        await updateVehicle({
          id: initial.id,
          description: desc.trim(),
          size,
          plate: plate.trim(),
        })
      } else {
        await createVehicle({
          description: desc.trim(),
          size,
          plate: plate.trim() || undefined,
        })
      }
      onDone()
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not save the car.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '8px' })} onSubmit={submit}>
      <span className="eyebrow">{initial ? 'Edit car' : 'Add a car'}</span>
      <Field label="Make, model and color">
        <Input
          id={`acc-car-${suffix}`}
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
          onChange={(v) => setSize(v as VehicleSize)}
        />
      </Field>
      <Field label="License plate (optional)">
        <Input
          id={`acc-plate-${suffix}`}
          value={plate}
          onChange={(e) => setPlate(e.target.value.toUpperCase())}
        />
      </Field>
      {err && <span className="err">{err}</span>}
      <div className="row wrap" style={cssVars({ '--g': '8px' })}>
        <button type="submit" className="btn sm" disabled={desc.trim().length < 2 || busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Save car'}
        </button>
        <Btn kind="ghost sm" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </form>
  )
}

/* Add (no initial) or edit (initial given) a place. */
function AddressForm({
  initial,
  onDone,
  onCancel,
}: {
  initial?: AddressDto
  onDone: () => void
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? 'Home')
  const [line1, setLine1] = useState(initial?.line1 ?? '')
  const [city, setCity] = useState(initial?.city ?? 'Palo Alto')
  const [zip, setZip] = useState(initial?.zip ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const suffix = initial ? String(initial.id) : 'new'

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (line1.trim().length < 3 || busy) return
    setBusy(true)
    setErr('')
    try {
      if (initial) {
        await updateAddress({
          id: initial.id,
          title: title.trim() || 'Home',
          line1: line1.trim(),
          city: city.trim(),
          zip: zip.trim(),
          note: note.trim(),
        })
      } else {
        await createAddress({
          title: title.trim() || 'Home',
          line1: line1.trim(),
          city: city.trim(),
          zip: zip.trim() || undefined,
          note: note.trim() || undefined,
          permissionConfirmed: true,
        })
      }
      onDone()
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'Could not save the address.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card stack" style={cssVars({ '--g': '8px' })} onSubmit={submit}>
      <span className="eyebrow">{initial ? 'Edit place' : 'Add a place'}</span>
      <Field label="Label">
        <Input
          id={`acc-title-${suffix}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label="Street address">
        <Input
          id={`acc-line1-${suffix}`}
          placeholder="250 University Ave"
          value={line1}
          onChange={(e) => setLine1(e.target.value)}
        />
      </Field>
      <div className="fgrid">
        <Field label="City">
          <Input id={`acc-city-${suffix}`} value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        <Field label="ZIP">
          <Input id={`acc-zip-${suffix}`} value={zip} onChange={(e) => setZip(e.target.value)} />
        </Field>
      </div>
      <Field label="Note for the washer (optional)">
        <Input
          id={`acc-note-${suffix}`}
          placeholder="Gate code, parking spot"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      {err && <span className="err">{err}</span>}
      <div className="row wrap" style={cssVars({ '--g': '8px' })}>
        <button type="submit" className="btn sm" disabled={line1.trim().length < 3 || busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Save place'}
        </button>
        <Btn kind="ghost sm" onClick={onCancel}>
          Cancel
        </Btn>
      </div>
    </form>
  )
}
