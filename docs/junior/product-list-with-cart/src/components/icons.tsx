// The starter SVGs, inlined so CSS can color them: fill="currentColor" follows the text color,
// which is how the stepper and remove icons change color on hover. An <img src="x.svg"> can't do that.

export function IconIncrement() {
  return (
    <svg aria-hidden="true" width="10" height="10" fill="none" viewBox="0 0 10 10">
      <path
        fill="currentColor"
        d="M10 4.375H5.625V0h-1.25v4.375H0v1.25h4.375V10h1.25V5.625H10v-1.25Z"
      />
    </svg>
  )
}

export function IconDecrement() {
  return (
    <svg aria-hidden="true" width="10" height="2" fill="none" viewBox="0 0 10 2">
      <path fill="currentColor" d="M0 .375h10v1.25H0V.375Z" />
    </svg>
  )
}

export function IconRemove() {
  return (
    <svg aria-hidden="true" width="10" height="10" fill="none" viewBox="0 0 10 10">
      <path
        fill="currentColor"
        d="M8.375 9.375 5 6 1.625 9.375l-1-1L4 5 .625 1.625l1-1L5 4 8.375.625l1 1L6 5l3.375 3.375-1 1Z"
      />
    </svg>
  )
}
