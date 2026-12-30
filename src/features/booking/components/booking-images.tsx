import type { ImageRes } from '../booking.types'
import { cssVars } from '@/lib/style'

/* Before and after photos of a booking (Cloudinary URLs from the Image table). */
export function BookingImages({ images }: { images?: ImageRes[] }) {
  const list = images ?? []
  const before = list.filter((i) => i.type === 'before')
  const after = list.filter((i) => i.type === 'after')
  if (!before.length && !after.length) {
    return <span className="muted small">No before/after photos yet.</span>
  }
  return (
    <div className="stack" style={cssVars({ '--g': '12px' })}>
      {before.length > 0 && <PhotoGroup label="Before" images={before} />}
      {after.length > 0 && <PhotoGroup label="After" images={after} />}
    </div>
  )
}

function PhotoGroup({ label, images }: { label: string; images: ImageRes[] }) {
  return (
    <div className="stack" style={cssVars({ '--g': '6px' })}>
      <span className="eyebrow">{label}</span>
      <div className="grid" style={cssVars({ '--min': '140px', '--g': '8px' })}>
        {images.map((img) => (
          <figure
            key={img.id}
            className="card"
            style={{ margin: 0, padding: 0, overflow: 'hidden' }}
          >
            <a href={img.url} target="_blank" rel="noreferrer">
              <img
                src={img.url}
                alt={`${label} photo`}
                style={{ width: '100%', height: 160, objectFit: 'cover', display: 'block' }}
              />
            </a>
            <figcaption className="muted xs" style={{ padding: '6px 8px' }}>
              {label} photo
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
