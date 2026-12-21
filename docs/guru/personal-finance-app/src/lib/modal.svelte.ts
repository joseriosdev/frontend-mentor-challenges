/**
 * What the pages and the footer share about their modals: which one is open, and what
 * happens once it is closed. Kind is a discriminated union, so two can never be open at once.
 */
export class ModalState<Kind extends { kind: string }> {
  #current = $state.raw<Kind | null>(null);
  #announcement = $state('');
  #result = '';

  /** The open modal, or null. */
  get current(): Kind | null {
    return this.#current;
  }

  /** Text for the live region of the page. */
  get announcement(): string {
    return this.#announcement;
  }

  open(modal: Kind) {
    this.#result = '';
    this.#announcement = '';
    this.#current = modal;
  }

  /** Screen readers can't hear the page behind a modal, so the message waits until it is closed. */
  announceOnClose(message: string) {
    this.#result = message;
  }

  /** For the modal's onclose. An arrow function, so it can be passed on without losing `this`. */
  onclose = () => {
    this.#current = null;
    this.#announcement = this.#result;
    // The dialog gives the focus back to its opener. That one can be gone (a deleted card) or
    // disabled by now (the tenth budget, an emptied pot): the heading is the next best place.
    if (document.activeElement?.matches('body, :disabled')) document.querySelector('h1')?.focus();
  };
}
