import { Component, input } from '@angular/core';
import { DESKTOP_MEDIA, ResponsiveImg } from '../../core/content';

/**
 * Art direction: the mobile crop is the default <img>, the desktop crop is a <source>
 * the browser picks from 48rem. The parent decides the size; the image covers it.
 */
@Component({
  selector: 'app-responsive-image',
  styleUrl: './responsive-image.scss',
  templateUrl: './responsive-image.html',
})
export class ResponsiveImage {
  readonly image = input.required<ResponsiveImg>();
  /** true only for the first photo on screen (the hero) */
  readonly eager = input(false);

  protected readonly desktopMedia = DESKTOP_MEDIA;
}
