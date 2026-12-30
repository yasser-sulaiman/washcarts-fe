import { WifiOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { NET_MSG, isOffline } from '@/config/phases'
import { useStore } from '@/store/use-store'

/* S-26.6: the calm guard for anything that needs the network (customer,
 * washer, application, team pages): the buttons and fields inside wait, links
 * still open, and one line says why. Use it around an action block, or
 * <Sheet net> for a whole sheet. */
export function NetNote({ id }: { id?: string }) {
  const { s } = useStore()
  if (!isOffline(s)) return null
  return (
    <div className="netnote" id={id} role="status">
      <WifiOff size={16} aria-hidden="true" />
      <span>{NET_MSG}</span>
    </div>
  )
}

export function NetGuard({
  children,
  id,
  note = true,
}: {
  children?: ReactNode
  id?: string
  note?: boolean
}) {
  const { s } = useStore()
  if (!isOffline(s)) return children as ReactNode
  return (
    <fieldset disabled className="netg">
      {note && <NetNote id={id} />}
      {children}
    </fieldset>
  )
}
