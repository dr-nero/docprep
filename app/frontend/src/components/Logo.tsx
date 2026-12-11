/** Smarter Patient mark: two chat bubbles with a plus. Drawn inline so nothing loads from outside. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" fill="none">
      <path d="M22 14h9a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-1v4l-5-4h-3a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5z" fill="#a9ecd2" />
      <path d="M9 5h13a6 6 0 0 1 6 6v9a6 6 0 0 1-6 6h-7l-6 5v-5.2A6 6 0 0 1 3 20v-9a6 6 0 0 1 6-6z" fill="#22b888" />
      <path d="M15.5 11v9M11 15.500h9" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}
