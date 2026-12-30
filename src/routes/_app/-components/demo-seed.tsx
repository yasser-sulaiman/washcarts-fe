import { useEffect } from 'react'
import { go } from '@/lib/router'
import { useStore } from '@/store/use-store'

/* showcase shortcuts: load a sample washer application, then show its status */
export function DemoSeed({ kind }: { kind: 'review' | 'approved' }) {
  const { set } = useStore()
  useEffect(() => {
    const t = new Date().toISOString()
    const c = (k: string) => [k, { at: t, ver: '2026-12-15' }]
    set({
      wapp: {
        phone: '(650) 555-0177',
        verified: true,
        session: true,
        status: kind === 'approved' ? 'approved' : 'review',
        step: 10,
        submittedAt: Date.now(),
        appId: 'a-demo',
        suggested: 2,
        level: kind === 'approved' ? 2 : null,
        consents: Object.fromEntries(
          ['terms', 'privacy', 'notice', 'sms', 'biometric', 'contractor'].map(c),
        ),
        data: {
          name: 'Maria Gomez',
          email: '',
          areas: ['Palo Alto', 'Menlo Park'],
          exp: 'Yes, on my own',
          kit: 'Pressure washer and vacuum',
          ride: 'My own car',
          ins: true,
          id: {
            front: 'ok',
            back: 'ok',
            frontImg: 'samples/id-front.jpg',
            backImg: 'samples/id-back.jpg',
            confirmed: true,
            exp: '2029-08-12',
          },
          selfie: 'ok',
          selfieImg: 'samples/selfie.jpg',
          kitPics: {
            all: 'samples/kit.jpg',
            sprays: 'samples/kit.jpg',
            towels: 'samples/kit.jpg',
            pw: 'samples/kit.jpg',
            vac: 'samples/kit.jpg',
          },
        },
      },
    })
    go('w-status')
  }, [kind, set])
  return null
}
