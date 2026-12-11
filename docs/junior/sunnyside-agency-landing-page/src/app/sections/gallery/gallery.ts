import { Component } from '@angular/core';
import { GALLERY } from '../../core/content';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

@Component({
  selector: 'app-gallery',
  imports: [ResponsiveImage],
  styleUrl: './gallery.scss',
  templateUrl: './gallery.html',
})
export class Gallery {
  protected readonly photos = GALLERY;
}
