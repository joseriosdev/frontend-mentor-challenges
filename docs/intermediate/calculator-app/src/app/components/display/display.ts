import { Component, computed, input } from '@angular/core';

/** Values longer than this get a smaller font so they still fit on one line */
const LONG_VALUE_LENGTH = 12;

/** Presentational: shows what it is given, knows nothing about the store */
@Component({
  selector: 'app-display',
  templateUrl: './display.html',
  styleUrl: './display.css',
})
export class Display {
  readonly expression = input.required<string>();
  readonly value = input.required<string>();
  readonly error = input(false);

  protected readonly isLong = computed(() => this.value().length > LONG_VALUE_LENGTH);
}
