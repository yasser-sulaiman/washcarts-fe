import { useState } from 'react'
import { Btn, Field, Input } from '@/components/ui'
import { extractApiErrorMessage } from '@/lib/axios'
import { cssVars } from '@/lib/style'
import {
  normalizePhone,
  sendLoginCode,
  startCodeSession,
  type LoginIdentifier,
} from '../auth.api'
import type { UserRes } from '../auth.types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* Email-or-phone + 6-digit code login against the backend:
 *   POST /v1/auth/login/code  { phone } or { email } -> code created + emailed to the account's email
 *   POST /v1/auth/login/code/confirm { phone | email, code } -> token pair + profile
 * The code must match the emailed code (10 minutes, 5 attempts); the
 * identifier must belong to an existing, active account with an email
 * address. */
export function CodeLoginForm({
  onLoggedIn,
  submitLabel = 'Open my profile',
}: {
  onLoggedIn: (user: UserRes) => void
  submitLabel?: string
}) {
  const [stage, setStage] = useState<0 | 1>(0)
  const [identifier, setIdentifier] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const value = identifier.trim()
  const isEmail = value.includes('@')
  const digits = normalizePhone(value)
  const okIdentifier = isEmail ? EMAIL_RE.test(value) : digits.length >= 10
  const payload = (): LoginIdentifier =>
    isEmail ? { email: value.toLowerCase() } : { phone: digits }

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!okIdentifier || busy) return
    setBusy(true)
    setErr('')
    try {
      await sendLoginCode(payload())
      setStage(1)
      setCode('')
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status
      setErr(
        status === 404
          ? 'No account with that email or number yet. Create an account first.'
          : extractApiErrorMessage(error) || 'Could not send a code to this account.',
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
      const user = await startCodeSession(payload(), code)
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
        <Field
          label="Email or mobile number"
          hint="Use the email or phone number on your account. The code is emailed to you."
        >
          <Input
            id="si-identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            autoFocus
            placeholder="you@example.com or (650) 555-0123"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </Field>
        {err && (
          <span className="err" role="alert">
            {err}
          </span>
        )}
        <button className="btn block" disabled={!okIdentifier || busy}>
          {busy ? 'Sending…' : 'Email me a code'}
        </button>
      </form>
    )
  }

  return (
    <form className="stack" style={cssVars({ '--g': '10px' })} onSubmit={confirm}>
      <p className="muted small">
        Enter the 6-digit code we emailed to the address on your account. It expires in 10 minutes.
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
        Use a different email or number
      </Btn>
    </form>
  )
}
