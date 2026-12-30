import { BRAND } from '@/config/brand'
import { SYMBOL, SYMBOL_VB, WORD, WORD_VB } from './brand-art'

/* the three-color symbol without a box, and the wordmark in the text color of the theme */
export function Logo({ word = true }: { word?: boolean }) {
  return (
    <span className="brand" aria-label={BRAND.name}>
      <svg className="bmark" viewBox={SYMBOL_VB} aria-hidden="true">
        {SYMBOL.map(([c, d], i) => (
          <path key={i} fill={c} d={d} />
        ))}
      </svg>
      {word && (
        <b>
          <svg className="bword" viewBox={WORD_VB} aria-hidden="true">
            <path fill="currentColor" d={WORD} />
          </svg>
        </b>
      )}
    </span>
  )
}
