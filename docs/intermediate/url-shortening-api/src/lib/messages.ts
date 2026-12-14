/** Every user-facing error string, shared by the logic, the components and the tests. */
export const ERROR_MESSAGES = {
  empty: 'Please add a link',
  invalid: 'Please enter a valid link',
  rejected: "This link can't be shortened. Check it and try again.",
  rateLimited: 'Too many links at once. Wait a moment and try again.',
  unavailable: "The shortening service isn't available right now. Try again later.",
  timeout: 'The service took too long to answer. Try again.',
  network: "Couldn't reach the shortening service. Check your connection.",
} as const;
