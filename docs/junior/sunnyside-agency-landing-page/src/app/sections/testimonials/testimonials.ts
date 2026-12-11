import { Component } from '@angular/core';
import { TESTIMONIALS } from '../../core/content';

@Component({
  selector: 'app-testimonials',
  styleUrl: './testimonials.scss',
  templateUrl: './testimonials.html',
})
export class Testimonials {
  protected readonly testimonials = TESTIMONIALS;
}
