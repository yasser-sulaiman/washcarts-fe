import type { CSSProperties } from 'react'

/** CSSProperties that also accepts CSS custom properties, e.g. { '--g': '8px' }. */
export type CSSVars = CSSProperties & Record<`--${string}`, string | number | undefined>

/** Identity helper so style objects with CSS custom properties type-check. */
export const cssVars = (style: CSSVars): CSSProperties => style as CSSProperties
