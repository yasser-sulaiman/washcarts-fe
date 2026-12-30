import { useEffect, useState } from 'react'

/* re-renders on an interval; used for countdowns (offers, sign-in codes) */
export function useTick(ms = 1000): number {
  const [n, set] = useState(0)
  useEffect(() => {
    const t = setInterval(() => set((x) => x + 1), ms)
    return () => clearInterval(t)
  }, [ms])
  return n
}
