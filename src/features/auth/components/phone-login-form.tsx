import { useState } from 'react'
import { Btn, Field, Input } from '@/components/ui'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'
import { normalizePhone, sendLoginCode, startPhoneSession } from '../auth.api'
import type { UserRes } from '../auth.types'

/* Phone + 6-digit code login against the backend:
 *   POST /v1/auth/login/phone  { phone }        -> code created + sent by SMS (Twilio)
 *   POST /v1/auth/login/phone/confirm { phone, code } -> token pair + profile
 * The code must match the texted code (10 minutes, 5 attempts); the phone
 * must belong to an existing, active account. */
export function PhoneLoginForm({
  onLoggedIn,
  submitLabel = 'Open my profile',
}: {
  onLoggedIn: (user: UserRes) => void
  submitLabel?: string
}) {
  const [stage, setStage] = useState<0 | 1>(0)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const digits = normalizePhone(phone)
  const okPhone = digits.length >= 10

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!okPhone || busy) return
    setBusy(true)
    setErr('')
    try {
      await sendLoginCode(digits)
      setStage(1)
      setCode('')
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status
      setErr(
        status === 404
          ? 'No account with this number yet. Create an account first.'
          : extractApiErrorMessage(error) || 'Could not send a code to this number.',
      )
    } finally {
      setBusy(false)
    }
  }

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (code.length !== 6 || busy) return
    setBusy(true)
    setErr('')
    try {
      const user = await startPhoneSession(digits, code)
      onLoggedIn(user)
    } catch (error) {
      setErr(extractApiErrorMessage(error) || 'That code could not be confirmed.')
    } finally {
      setBusy(false)
    }
  }

  if (stage === 0) {
    return (
      <form className="stack" style={cssVars({ '--g': '10px' })} onSubmit={requestCode}>
        <Field label="Mobile number" hint="Use the number on your account (digits only).">
          <Input
            id="si-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            autoFocus
            placeholder="6505550123"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        {err && (
          <span className="err" role="alert">
            {err}
          </span>
        )}
        <button className="btn block" disabled={!okPhone || busy}>
          {busy ? 'Sending…' : 'Text me a code'}
        </button>
      </form>
    )
  }

  return (
    <form className="stack" style={cssVars({ '--g': '10px' })} onSubmit={confirm}>
      <p className="muted small">
        Enter the 6-digit code we texted to {digits}. It expires in 10 minutes.
      </p>
      <Field label="Code">
        <Input
          id="si-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
      </Field>
      {err && (
        <span className="err" role="alert">
          {err}
        </span>
      )}
      <button className="btn block" disabled={code.length !== 6 || busy}>
        {busy ? 'Signing in…' : submitLabel}
      </button>
      <Btn
        kind="ghost sm"
        style={{ alignSelf: 'start' }}
        onClick={() => {
          setStage(0)
          setErr('')
          setCode('')
        }}
      >
        Use a different number
      </Btn>
    </form>
  )
}
