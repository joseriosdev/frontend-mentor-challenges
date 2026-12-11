import { Component, input } from '@angular/core';
import { Service } from '../../core/content';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

/** A photo tile with its heading and text over the lower part. Presentational. */
@Component({
  selector: 'app-service-card',
  imports: [ResponsiveImage],
  styleUrl: './service-card.scss',
  templateUrl: './service-card.html',
})
export class ServiceCard {
  readonly service = input.required<Service>();
}
