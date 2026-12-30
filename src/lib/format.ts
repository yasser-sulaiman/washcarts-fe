/* phone number shaped as it is typed: (650) 555-0123, at most 10 digits */
export const typePhone = (v: string): string => {
  const d = String(v)
    .replace(/\D/g, '')
    .replace(/^1(?=\d{10})/, '')
    .slice(0, 10)
  return d.length < 4
    ? d
    : d.length < 7
      ? `(${d.slice(0, 3)}) ${d.slice(3)}`
      : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

export const mmss = (sec: number): string =>
  `${Math.max(0, Math.floor(sec / 60))}:${String(Math.max(0, sec % 60)).padStart(2, '0')}`

export const initials = (n: string): string =>
  n
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/* a washer is shown to customers as first name and last initial, with a photo (Uber, DoorDash and Lyft do the same) */
export const shortName = (n?: string | null): string => {
  const [a, ...b] = (n || '').split(' ')
  return b.length ? `${a} ${b[b.length - 1][0]}.` : a
}
