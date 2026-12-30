export type ServiceKey = 'exterior' | 'mobile' | 'shop'

export interface ServiceConfig {
  name: string
  short: string
  blurb: string
  time: string
  /* one net price per vehicle size; a Detail Shop has a price for a sedan only, the rest is quoted */
  price: Record<string, number>
  market: string
  who: string
  img: string
}

export const SERVICES: Record<ServiceKey, ServiceConfig> = {
  exterior: {
    name: 'Quick Exterior Wash',
    short: 'Exterior',
    blurb: 'Waterless hand wash of the outside, wherever your car is parked.',
    time: '30–45 min',
    price: { Sedan: 50, SUV: 70, 'Large SUV or truck': 80 },
    market: '$85–125',
    who: 'Local washer',
    img: 'exterior',
  },
  mobile: {
    name: 'Mobile Detailing',
    short: 'Inside & out',
    blurb:
      'Detailed inside and out at your place with a pressure washer: stains, seats, leather, wax.',
    time: '2.5–4 hours',
    price: { Sedan: 199, SUV: 229, 'Large SUV or truck': 239 },
    market: '$200–300',
    who: 'Mobile detailer',
    img: 'detail',
  },
  shop: {
    name: 'Detail Shop',
    short: 'Partner shop',
    blurb: 'Full detail at a partner shop, like engine bay cleaning. We book it for you.',
    time: 'Half a day or more',
    price: { Sedan: 270 },
    market: '$400–500',
    who: 'Detail shop',
    img: 'shop',
  },
}

/* what the washer is offered: exterior by vehicle size, add-ons on top; detailing at most $50 an hour */
export const PAYOUT: Record<'exterior' | 'mobile', Record<string, number>> = {
  exterior: { Sedan: 40, SUV: 50, 'Large SUV or truck': 60 },
  mobile: { Sedan: 100, SUV: 110, 'Large SUV or truck': 120 },
}

/* add-ons a washer can suggest (or a customer add) before the wash starts. Fixed prices go straight to the customer; amounts that vary go to the team first (14 Dec rules: nothing is added without the customer's yes) */
export interface Extra {
  k: string
  label: string
  sub: string
  amount?: number
  amounts?: number[]
  pay?: number
  inside?: boolean
  team?: boolean
  special?: boolean
}

export const EXTRAS: Extra[] = [
  {
    k: 'interior',
    label: 'Quick interior',
    sub: 'Vacuum, wipe-down and inside windows',
    amount: 20,
    pay: 12,
    inside: true,
  },
  {
    k: 'windows',
    label: 'Interior windows',
    sub: 'The inside of every window',
    amount: 10,
    pay: 10,
    inside: true,
  },
  {
    k: 'wax',
    label: 'Exterior wax',
    sub: 'Hand wax after the wash. Not for matte paint',
    amount: 5,
    pay: 5,
  },
  {
    k: 'dirty',
    label: 'More thorough wash',
    sub: 'The car is dirtier than described. Up to +$20',
    amounts: [10, 15, 20],
    team: true,
  },
  {
    k: 'special',
    label: 'Special job',
    sub: 'Pet hair, odor, mold or clay',
    team: true,
    special: true,
  },
]
