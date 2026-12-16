// icon-arrow.svg inlined, with currentColor so the button decides its colour.
export default function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="11" height="14" viewBox="0 0 11 14" className={className}>
      <path fill="none" stroke="currentColor" strokeWidth={3} d="M2 1l6 6-6 6" />
    </svg>
  )
}
