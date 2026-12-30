import { useEffect, useState } from 'react'

/* the current epoch time in ms, refreshed on an interval; for countdowns the
 * render reads this state instead of calling Date.now() (components stay pure) */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}
