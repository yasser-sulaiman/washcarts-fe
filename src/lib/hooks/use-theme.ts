import { useEffect, useState } from 'react'

export type Theme = 'system' | 'light' | 'dark'

const ls = {
  get: (k: string, d: string): string => {
    try {
      return localStorage.getItem(k) ?? d
    } catch {
      return d
    }
  },
  set: (k: string, v: string): void => {
    try {
      localStorage.setItem(k, v)
    } catch {
      /* storage unavailable */
    }
  },
}

/* theme in localStorage ('wc-theme'); html.dk = the theme actually shown, so the hero can follow System, Light and Dark */
export function useTheme(): [Theme, (t: Theme) => void] {
  const [t, set] = useState<Theme>(() => ls.get('wc-theme', 'system') as Theme)
  useEffect(() => {
    const el = document.documentElement
    if (t === 'system') el.removeAttribute('data-theme')
    else el.setAttribute('data-theme', t)
    ls.set('wc-theme', t)
    /* Safari paints the band under the clock from theme-color: keep it the page color of the theme actually shown */
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const f = () => {
      const dk = t === 'dark' || (t === 'system' && mq.matches)
      el.classList.toggle('dk', dk)
      document.querySelectorAll('meta[name=theme-color]').forEach((m) => {
        m.setAttribute('content', dk ? '#0B0C0E' : '#FFFFFF')
        m.removeAttribute('media')
      })
    }
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [t])
  return [t, set]
}
