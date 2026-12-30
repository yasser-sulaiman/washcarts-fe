export interface Review {
  id: string
  who: string
  stars: number
  text: string
  req: string
  ok: boolean
}

/* customer reviews (sample): the team picks which ones are shown (s.reviewsShown); the home page reads the same list */
export const REVIEWS: Review[] = [
  {
    id: 'rv1',
    who: 'Daniel R.',
    stars: 4,
    text: 'Came to my driveway on time. The car looks great.',
    req: 'r1039',
    ok: true,
  },
  {
    id: 'rv2',
    who: 'Jane D.',
    stars: 5,
    text: 'Booked from my desk, came back to a clean car.',
    req: 'r1038',
    ok: true,
  },
  {
    id: 'rv3',
    who: 'Olivia P.',
    stars: 3,
    text: 'Good wash, the wheels needed another pass.',
    req: 'r1030',
    ok: false,
  },
]
