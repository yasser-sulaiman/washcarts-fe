import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Camera, LogOut } from 'lucide-react'
import { useRef, useState } from 'react'
import { Page } from '@/components/layout/page'
import { Badge, Btn, KV, Section } from '@/components/ui'
import { AuthGate } from '@/features/auth/components/auth-gate'
import { signOut } from '@/features/auth/auth.api'
import { fetchMyCompany } from '@/features/account/account.api'
import { uploadImage } from '@/features/images/images.api'
import { extractApiErrorMessage } from '@/lib/axios'
import { go } from '@/lib/router'
import { cssVars } from '@/lib/style'
import { profileRouteOf, useSessionStore } from '@/store/session.store'

/* The washer's own company profile (GET /v1/company/me): kind, online state,
 * level, areas, rating and completed jobs. Profile photo uploads go to
 * Cloudinary with type "profile". */
export function WasherProfilePage() {
  return (
    <AuthGate surface="washer" redirectTo={profileRouteOf}>
      {() => <WasherProfile />}
    </AuthGate>
  )
}

function WasherProfile() {
  const queryClient = useQueryClient()
  const user = useSessionStore((st) => st.user)
  const [err, setErr] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const { data: company, isLoading } = useQuery({
    queryKey: ['company', 'me'],
    queryFn: fetchMyCompany,
  })

  const upload = async (file: File | undefined) => {
    if (!file || uploading) return
    setUploading(true)
    setErr('')
    try {
      const img = await uploadImage(file, 'profile')
      if (user) useSessionStore.getState().setUser({ ...user, profileImageUri: img.url })
      await queryClient.invalidateQueries({ queryKey: ['profile'] })
    } catch (e) {
      setErr(extractApiErrorMessage(e) || 'Could not upload the photo.')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const signOutNow = async () => {
    await signOut()
    go('home')
  }

  return (
    <Page
      title="Washer profile"
      sub="Your washer company on WashCarts."
      actions={
        <Btn kind="sm line" icon={LogOut} onClick={() => void signOutNow()}>
          Sign out
        </Btn>
      }
    >
      {user && (
        <div className="card row" style={cssVars({ '--g': '12px' })}>
          {user.profileImageUri ? (
            <img
              src={user.profileImageUri}
              alt=""
              style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }}
            />
          ) : null}
          <span className="grow">
            <b style={{ display: 'block' }}>{user.name}</b>
            <span className="muted small">{user.phone}</span>
          </span>
          <input
            ref={fileRef}
            id="washers-photo"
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
      )}
      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}

      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : company ? (
        <Section title="Company">
          <div className="card">
            <KV
              rows={[
                ['Name', company.name],
                ['Kind', company.kind?.replace(/_/g, ' ')],
                [
                  'Online',
                  company.online ? (
                    <Badge tone="ok">Online</Badge>
                  ) : (
                    <Badge>Offline — the team cannot assign new jobs</Badge>
                  ),
                ],
                ['Level', company.level],
                ['Areas', (company.areas ?? []).join(', ')],
                ['Sensitive surfaces', company.sensitiveSurfaces ? 'Yes' : 'No'],
                [
                  'Rating',
                  typeof company.rating === 'number' ? `★ ${company.rating.toFixed(1)}` : undefined,
                ],
                ['Jobs completed', company.jobsCompleted],
                [
                  'Stripe payouts',
                  company.stripeAccount
                    ? company.stripeAccount
                    : 'Not connected — the team cannot assign new jobs',
                ],
              ]}
            />
          </div>
        </Section>
      ) : null}
    </Page>
  )
}
