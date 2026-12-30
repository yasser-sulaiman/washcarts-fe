import { useEffect, useRef } from 'react'
import { useAppStore, type AppData } from './app.store'

/* Prototype only: a completed wash is charged on its own, a moment after the
 * after photos land; no approval step. A declined card becomes "payment failed". */
export function useMockCharging(): void {
  const requests: AppData[] | undefined = useAppStore((st) => st.data.requests)
  const charging = useRef(new Set<string>())

  useEffect(() => {
    ;(requests || [])
      .filter((r) => r.status === 'done' && !charging.current.has(r.id))
      .forEach((r) => {
        charging.current.add(r.id)
        setTimeout(() => {
          charging.current.delete(r.id)
          useAppStore.setState((p) => {
            const x: AppData | undefined = (p.data.requests || []).find(
              (y: AppData) => y.id === r.id,
            )
            if (!x || x.status !== 'done') return p
            const fail = p.data.declineNext
            const amt = typeof x.price === 'number' ? '$' + x.price : x.price
            return {
              data: {
                ...p.data,
                declineNext: false,
                requests: p.data.requests.map((y: AppData) =>
                  y.id === r.id
                    ? {
                        ...y,
                        status: fail ? 'payfail' : 'paid',
                        paidAt: fail ? undefined : Date.now(),
                        log: [
                          ...y.log,
                          [
                            fail
                              ? `${p.data.me.card} declined for ${amt}`
                              : `Card charged ${amt} · receipt emailed`,
                            'Just now',
                          ],
                        ],
                      }
                    : y,
                ),
              },
            }
          })
        }, 1500)
      })
  }, [requests])
}
