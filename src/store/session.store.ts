import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TokenPairRes, UserRes } from '@/features/auth/auth.types'

/** The three surfaces of the app, derived from the signed-in user. */
export type Surface = 'customer' | 'washer' | 'team'

export function surfaceOf(user: UserRes | null | undefined): Surface {
  if (!user) return 'customer'
  if (user.role?.name === 'ROOT' || user.company?.type === 'ROOT') return 'team'
  if (user.company?.type === 'INDIVIDUAL_WASHER') return 'washer'
  return 'customer'
}

/** Prototype route key the user lands on after signing in. */
export function homeRouteOf(user: UserRes | null | undefined): string {
  const surface = surfaceOf(user)
  if (surface === 'team') return 't-requests'
  if (surface === 'washer') return 'w-jobs'
  return 'washes'
}

/** Prototype route key of the profile page for the user's surface. */
export function profileRouteOf(user: UserRes | null | undefined): string {
  const surface = surfaceOf(user)
  if (surface === 'washer') return 'w-profile'
  if (surface === 'team') return 't-requests'
  return 'account'
}

interface SessionState {
  accessToken: string | null
  refreshToken: string | null
  user: UserRes | null
  setSession: (tokens: TokenPairRes, user: UserRes) => void
  setTokens: (tokens: TokenPairRes) => void
  setUser: (user: UserRes) => void
  clear: () => void
}

/* Real backend session: the access/refresh token pair + the loaded profile
 * (GET /v1/user/me). Persisted so a reload keeps the user signed in. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (tokens, user) =>
        set({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user }),
      setTokens: (tokens) =>
        set({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }),
      setUser: (user) => set({ user }),
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    { name: 'wc-session' },
  ),
)
