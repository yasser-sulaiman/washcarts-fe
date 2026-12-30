const FACES: Record<string, [string, string, string]> = {
  w1: ['#C68A5E', '#2A1E17', '#3B6FB6'],
  w2: ['#E0B08A', '#4A2C1A', '#1F9D62'],
  w3: ['#8D5A3B', '#141414', '#7C4DBC'],
  w4: ['#F1C9A5', '#7A4B2A', '#D9534F'],
  w5: ['#B57B52', '#2B2B2B', '#2E8FA3'],
  w9: ['#D9A47C', '#3A2418', '#E0567A'],
}

/* sample portrait until washers upload a real photo at sign-up */
export function Face({ id, size = 48 }: { id?: string; size?: number }) {
  const [skin, hair, shirt] = FACES[id || ''] || FACES.w1
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="face"
      role="img"
      aria-label="Washer photo"
    >
      <circle cx="32" cy="32" r="32" fill="var(--sky-soft, #DCE9F5)" />
      <path d="M10 64c2-13 11-19 22-19s20 6 22 19z" fill={shirt} />
      <rect x="27" y="36" width="10" height="10" rx="4" fill={skin} />
      <ellipse cx="32" cy="27" rx="11" ry="12.5" fill={skin} />
      <path
        d="M20.5 26c-1-9 5-14 11.5-14s12.5 4 11.5 14c-2-5-6-7-11.5-7s-9.5 2-11.5 7z"
        fill={hair}
      />
    </svg>
  )
}
