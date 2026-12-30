import { useEffect, useState } from 'react'

export interface ViewportState {
  w: number
  touch: boolean
  phone: boolean
  tablet: boolean
  desktop: boolean
}

/* device width and touch; keeps the visual-viewport CSS variables (--vvh, --vvt, --net-h) in sync for the chat screens */
export function useViewport(): ViewportState {
  const get = () => ({ w: window.innerWidth, touch: window.matchMedia('(pointer:coarse)').matches })
  const [v, set] = useState(get)
  useEffect(() => {
    const f = () => set(get())
    window.addEventListener('resize', f)
    const vv = window.visualViewport
    /* iOS Safari pans the page up when the keyboard opens; the chat already shrinks to the visible height, so undo the pan and pin it to the visible top */
    const k = () => {
      const st = document.documentElement.style
      const nb = document.getElementById('netbar')
      const nh = nb
        ? nb.offsetHeight
        : 0 /* S-26.6: the strip takes its height off every full-height screen */
      st.setProperty('--net-h', nh + 'px')
      st.setProperty('--vvh', (vv ? vv.height : window.innerHeight) - nh + 'px')
      const pin =
        vv && vv.scale === 1 && document.querySelector('.chat') && !document.querySelector('.scrim')
      if (pin && window.scrollY) window.scrollTo(0, 0)
      st.setProperty('--vvt', (pin ? Math.max(0, vv.offsetTop) : 0) + 'px')
      const kb = !!vv && window.innerHeight - vv.height > 150
      document.documentElement.toggleAttribute('data-kb', kb)
      /* keyboard open: show the end of the dock and the latest message, so the question and the Continue button stay in view */
      if (kb) {
        ;[0, 120, 350].forEach((ms0) =>
          setTimeout(() => {
            const dk = document.querySelector('.dock')
            const a = document.activeElement
            if (dk && a && dk.contains(a) && a.closest('.formcard'))
              a.scrollIntoView({ block: 'nearest' })
            else if (dk) dk.scrollTop = dk.scrollHeight
            const mb = document.querySelector('.chat .msgs')
            if (mb) mb.scrollTo({ top: mb.scrollHeight, behavior: 'instant' })
          }, ms0),
        )
      }
    }
    k()
    if (vv) {
      vv.addEventListener('resize', k)
      vv.addEventListener('scroll', k)
    }
    window.addEventListener('resize', k)
    const m = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
    if (m && !/interactive-widget/.test(m.content))
      m.content += ', interactive-widget=resizes-content'
    return () => {
      window.removeEventListener('resize', f)
      if (vv) {
        vv.removeEventListener('resize', k)
        vv.removeEventListener('scroll', k)
      }
      window.removeEventListener('resize', k)
    }
  }, [])
  return { ...v, phone: v.w < 760, tablet: v.w >= 760 && v.w < 1100, desktop: v.w >= 1100 }
}
