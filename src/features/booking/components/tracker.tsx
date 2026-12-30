import { Check } from 'lucide-react'

const TRACK: [string, string][] = [
  ['matching', 'Requested'],
  ['matched', 'Washer assigned'],
  ['enroute', 'On the way'],
  ['arrived', 'Arrived'],
  ['washing', 'Washing'],
  ['done', 'Done'],
]

/** The six plain steps of a wash (matching → done). */
export function Tracker({ status }: { status: string }) {
  if (status === 'cancelled') return null
  const at = status === 'paid' ? 5 : TRACK.findIndex(([k]) => k === status)
  if (at < 0) return null
  return (
    <ol className="tracker" aria-label={'Status: ' + TRACK[at][1]}>
      {TRACK.map(([k, l], n) => (
        <li key={k} className={n < at || (n === 5 && at === 5) ? 'on' : n === at ? 'now' : ''}>
          <span className="tk-dot">
            {(n < at || (n === 5 && at === 5)) && <Check size={12} strokeWidth={3} />}
          </span>
          <span className="tk-l">{l}</span>
        </li>
      ))}
    </ol>
  )
}
