import { Component, input } from '@angular/core';

/** The "sunnyside" wordmark, inlined so CSS `color` sets its fill (white header, green footer). */
@Component({
  selector: 'app-logo',
  styleUrl: './logo.scss',
  templateUrl: './logo.html',
})
export class Logo {
  /** true when it sits in a link that already has an accessible name */
  readonly decorative = input(false);
}
