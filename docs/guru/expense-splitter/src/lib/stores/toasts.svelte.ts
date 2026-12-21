export interface ToastInput {
  message: string;
  /** Only for screen readers: what changed because of it, such as the new balance */
  detail?: string;
  action?: { label: string; run: () => void };
  /** Move focus to the action at once: used when the button that was pressed has gone */
  focusAction?: boolean;
  /** Where focus goes if the toast closes while it is inside */
  returnFocus?: () => HTMLElement | null | undefined;
}

export interface Toast extends ToastInput {
  id: number;
}

/** Long enough to read the message and reach Undo; paused while hovered or focused */
const WITH_ACTION_MS = 8000;
const PLAIN_MS = 5000;

/** One toast at a time: a new one replaces the old one, as two Undo buttons would confuse */
class Toasts {
  #current = $state.raw<Toast | null>(null);
  #id = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #remaining = 0;
  #startedAt = 0;

  get current(): Toast | null {
    return this.#current;
  }

  show(input: ToastInput): void {
    // The old toast's timer goes with it: left running, it would close the new one early
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#current = { ...input, id: ++this.#id };
    this.#remaining = input.action ? WITH_ACTION_MS : PLAIN_MS;
    this.resume();
  }

  pause(): void {
    if (this.#timer === undefined) return;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#remaining -= Date.now() - this.#startedAt;
  }

  resume(): void {
    if (!this.#current || this.#timer !== undefined) return;
    this.#startedAt = Date.now();
    this.#timer = setTimeout(() => this.dismiss(), Math.max(this.#remaining, 1000));
  }

  /**
   * Checked here, while the toast is still on the page: if focus is inside it, removing it
   * would drop focus on the body, so it is sent where the toast says instead.
   */
  dismiss(): void {
    const toast = this.#current;
    const hadFocus = document.activeElement?.closest('[data-toast]') != null;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#current = null;
    if (toast && hadFocus) {
      const target = toast.returnFocus?.() ?? document.getElementById('main');
      queueMicrotask(() => target?.focus());
    }
  }
}

export const toasts = new Toasts();
