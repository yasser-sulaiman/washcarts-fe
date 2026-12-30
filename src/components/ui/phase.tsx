import type { ReactNode } from 'react'
import { pilotOnly } from '@/config/phases'
import { useStore } from '@/store/use-store'

/* phases: screens that belong to Phase 2 or later carry a tag; "Pilot only" in the Prototype panel hides them (decisions of 17 Dec) */
export function P2Tag({ later }: { later?: boolean }) {
  return (
    <span
      className="badge p2"
      title={later ? 'Planned after Phase 2' : 'Planned for Phase 2, not in the pilot'}
    >
      {later ? 'Later' : 'Phase 2'}
    </span>
  )
}

export function Phase2({
  children,
  later,
  tag = true,
  block,
}: {
  children?: ReactNode
  later?: boolean
  tag?: boolean
  block?: boolean
}) {
  const { s } = useStore()
  if (pilotOnly(s)) return null
  return block ? (
    <div className="p2wrap">
      {tag && <P2Tag later={later} />}
      {children}
    </div>
  ) : (
    <>
      {tag && <P2Tag later={later} />}
      {children}
    </>
  )
}
