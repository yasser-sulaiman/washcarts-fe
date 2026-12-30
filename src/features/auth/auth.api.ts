import { api, unwrap } from '@/lib/axios'
import { queryClient } from '@/lib/queryClient'
import { useSessionStore } from '@/store/session.store'
import type { LoginCodeRes, SignupReq, TokenPairRes, UserRes } from './auth.types'

/* Auth + own-profile endpoints (/v1/auth, /v1/user/me). */

/** Digits-only phone, so sign-up and login send the same canonical value. */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '')
}

export async function signup(req: SignupReq): Promise<UserRes> {
  const res = await api.post('/v1/auth/signup', req)
  return unwrap<UserRes>(res)
}

export async function sendLoginCode(phone: string): Promise<LoginCodeRes> {
  const res = await api.post('/v1/auth/login/phone', { phone })
  return unwrap<LoginCodeRes>(res)
}

export async function confirmLoginCode(phone: string, code: string): Promise<TokenPairRes> {
  const res = await api.post('/v1/auth/login/phone/confirm', { phone, code })
  return unwrap<TokenPairRes>(res)
}

export async function logoutRequest(refreshToken: string): Promise<void> {
  await api.post('/v1/auth/logout', { refreshToken })
}

export async function fetchMe(): Promise<UserRes> {
  const res = await api.get('/v1/user/me', {
    params: { preloads: 'Role,Company,Addresses,Vehicles' },
  })
  return unwrap<UserRes>(res)
}

/** Confirms the code, stores the tokens, loads the profile and saves the session. */
export async function startPhoneSession(phone: string, code: string): Promise<UserRes> {
  const tokens = await confirmLoginCode(phone, code)
  queryClient.clear()
  useSessionStore.getState().setTokens(tokens)
  try {
    const user = await fetchMe()
    useSessionStore.getState().setUser(user)
    return user
  } catch (err) {
    useSessionStore.getState().clear()
    throw err
  }
}

/** Signs out: revokes the refresh token on the server (best effort) and clears local state. */
export async function signOut(): Promise<void> {
  const refreshToken = useSessionStore.getState().refreshToken
  if (refreshToken) {
    try {
      await logoutRequest(refreshToken)
    } catch {
      /* the local session is cleared either way */
    }
  }
  useSessionStore.getState().clear()
  queryClient.clear()
}
