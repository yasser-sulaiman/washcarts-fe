import { CreditCard } from 'lucide-react'
import { priceOf } from '@/lib/money'
import { AppLink } from '@/lib/router'

/* a wash whose card charge was declined after the wash: the customer updates their card to finish paying */
export function PayDue({ s }: { s: any }) {
  return (
    <>
      {s.requests
        .filter((r: any) => r.mine && r.status === 'payfail')
        .map((r: any) => (
          <AppLink
            key={r.id}
            to={'wash-' + r.id}
            className="card row paydue"
            style={{ boxShadow: 'inset 0 0 0 2px var(--bad)' }}
          >
            <CreditCard size={20} />
            <span className="grow">
              <b style={{ display: 'block' }}>Payment due: {priceOf(r)}</b>
              <span className="small">
                Your card was declined after the wash. Update it to finish paying.
              </span>
            </span>
            <span className="btn sm">Update card</span>
          </AppLink>
        ))}
    </>
  )
}
