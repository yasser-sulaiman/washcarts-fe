/* extra photos on a job: damage found before the wash, or more after photos */
export const SPOTS = [
  'Front bumper',
  'Rear bumper',
  'Driver side',
  'Passenger side',
  'Hood or roof',
  'Wheels',
  'Windows or mirrors',
  'Inside',
]

export const MARKS = ['Scratch', 'Dent', 'Chip', 'Crack', 'Stain', 'Something else']

/* photos of a job taken at 'before' or 'after' */
export const picsOf = (r: any, at: string): any[] => (r.pics || []).filter((x: any) => x.at === at)
