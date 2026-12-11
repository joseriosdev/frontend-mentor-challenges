import { Component, input } from '@angular/core';
import { Feature } from '../../core/content';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

/** One image/text row. Presentational: it only renders its inputs. */
@Component({
  selector: 'app-feature-block',
  imports: [ResponsiveImage],
  styleUrl: './feature-block.scss',
  templateUrl: './feature-block.html',
})
export class FeatureBlock {
  readonly feature = input.required<Feature>();
  /** image on the left from md (the second row) */
  readonly reversed = input(false);
}
