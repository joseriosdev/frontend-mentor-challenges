type Option = { label: string; disabled?: boolean };

/**
 * The next enabled option from an index, moving by step. Stays put when there is none.
 * Home is nextEnabledIndex(options, -1, 1); End is nextEnabledIndex(options, options.length, -1).
 */
export function nextEnabledIndex(options: readonly Option[], from: number, step: 1 | -1): number {
  for (let index = from + step; index >= 0 && index < options.length; index += step) {
    if (!options[index].disabled) return index;
  }
  return from;
}

/**
 * The enabled option whose label starts with the typed text, or the current one when none does.
 * One letter, also when repeated ('gg'), looks after the current option, so it goes through
 * the matches. A longer text looks from the current option, so the highlight can stay there.
 */
export function typeahead(options: readonly Option[], text: string, current: number): number {
  const repeated = [...text].every((letter) => letter === text[0]);
  const search = repeated ? text[0] : text;
  const start = repeated ? current + 1 : current;
  for (let offset = 0; offset < options.length; offset++) {
    const index = (start + offset) % options.length;
    const { label, disabled } = options[index];
    if (!disabled && label.toLowerCase().startsWith(search.toLowerCase())) return index;
  }
  return current;
}
