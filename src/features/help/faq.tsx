import { Plus } from 'lucide-react'
import { priceTag } from '@/lib/money'

/* common questions: shown on the home page and on the Help page */
export const QA: [string, string | (() => string)][] = [
  [
    'How does WashCarts work?',
    `Tell the assistant about your car and where it's parked. We match you with a local washer, a mobile detailer or a partner shop, and send you photos when the job is done.`,
  ],
  /* E-30.1: the exterior prices come from the price helper, so an edit in Setup shows here */
  [
    'How much does a wash cost?',
    () =>
      `A Quick Exterior Wash is ${priceTag('exterior', 'Sedan')} for a sedan, ${priceTag('exterior', 'SUV')} for an SUV and ${priceTag('exterior', 'Large SUV or truck')} for a large vehicle. ` +
      'Mobile Detailing is $199 for a sedan, $229 for an SUV and $239 for a large vehicle, and a full detail at a partner shop is $270 for a sedan. You see your price before you book.',
  ],
  [
    'Do you need my water or electricity?',
    'Not for a Quick Exterior Wash: it is waterless. For Mobile Detailing we ask, and you get $10 off if your detailer can use yours.',
  ],
  [
    'Do I need to be there?',
    'Not for an exterior wash. For the inside, the car needs to be unlocked: be there, leave the key, or unlock it remotely when we text you.',
  ],
  [
    'When do I pay?',
    'Your card is added when you book and charged after the wash. For a partner shop we text you the exact price first, and you can say no.',
  ],
  [
    'What if I’m not happy with the wash?',
    'Tell us within 24 hours with a photo and we’ll arrange a free re-wash.',
  ],
  [
    'What if my washer is late?',
    'If they’re more than 15 minutes late, you get $10 off your next wash. If they can’t come, we send someone else.',
  ],
  [
    'Is a waterless wash safe for my paint?',
    'Yes, for everyday dust and dirt. The spray lifts the dirt and clean microfiber towels wipe it off. For heavy mud we recommend Mobile Detailing.',
  ],
  [
    'Who washes my car, and what if something is damaged?',
    'WashCarts is a marketplace: your wash is done by an independent local washer. They photograph your car before they start. If you think the wash caused damage, tell us within 24 hours with photos: we look into it, work with the washer and insurers as needed, and responsibility is assessed under the law.',
  ],
]

export const Faq = ({ n = 99 }: { n?: number }) => (
  <div>
    {QA.slice(0, n).map(([q, a]) => (
      <details className="faq" key={q}>
        <summary>
          {q}
          <Plus size={20} />
        </summary>
        <p>{typeof a === 'function' ? a() : a}</p>
      </details>
    ))}
  </div>
)
