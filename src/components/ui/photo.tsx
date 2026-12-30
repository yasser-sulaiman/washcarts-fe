import { ImagePlus } from 'lucide-react'
import { cssVars } from '@/lib/style'

/* drawn car sample: clean or dusty */
export function CarArt({ clean }: { clean?: boolean }) {
  return (
    <svg className="art" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="150" fill="#BFD4E6" />
      <rect y="98" width="200" height="52" fill="#8B9199" />
      <ellipse cx="100" cy="104" rx="74" ry="6" opacity=".22" />
      <path
        d="M30 96V80q0-8 10-11l22-5q14-18 34-18h28q18 0 30 16l10 4q8 4 8 14v16z"
        fill={clean ? '#fff' : '#D2CBBB'}
      />
      <path d="M68 64q11-13 27-13h8v14zM108 51h16q13 0 22 14h-38z" fill="#2B3440" />
      {!clean &&
        [
          [52, 74],
          [70, 82],
          [96, 70],
          [118, 84],
          [140, 76],
          [128, 66],
        ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#8A7A5E" opacity=".45" />)}
      {clean && <path d="M150 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff" />}
      <circle cx="60" cy="97" r="12" fill="#15181C" />
      <circle cx="142" cy="97" r="12" fill="#15181C" />
    </svg>
  )
}

/* sample photo tile: tap to add a drawn car, clean or dusty */
export function Photo({
  label,
  full,
  clean,
  onAdd,
  dmg,
  onRemove,
}: {
  label?: string
  full?: boolean
  clean?: boolean
  onAdd?: () => void
  dmg?: boolean
  onRemove?: () => void
}) {
  if (!full) {
    return (
      <button type="button" className="photo" onClick={onAdd} disabled={!onAdd}>
        <span className="stack center" style={cssVars({ '--g': '4px' })}>
          <ImagePlus size={20} />
          {label}
        </span>
      </button>
    )
  }
  return (
    <div className={'photo full' + (dmg ? ' dmg' : '')}>
      <CarArt clean={clean} />
      <em>{label}</em>
      {onRemove && (
        <button type="button" className="ph-x" aria-label={'Remove ' + label} onClick={onRemove}>
          ×
        </button>
      )}
    </div>
  )
}
