import { Component } from '@angular/core';
import { HERO_IMAGE } from '../../core/content';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

@Component({
  selector: 'app-hero',
  imports: [ResponsiveImage],
  styleUrl: './hero.scss',
  templateUrl: './hero.html',
})
export class Hero {
  protected readonly image = HERO_IMAGE;
}
