import { Component } from '@angular/core';
import { FEATURES, SERVICES } from './core/content';
import { SiteFooter } from './layout/site-footer/site-footer';
import { SiteHeader } from './layout/site-header/site-header';
import { FeatureBlock } from './sections/feature-block/feature-block';
import { Gallery } from './sections/gallery/gallery';
import { Hero } from './sections/hero/hero';
import { ServiceCard } from './sections/service-card/service-card';
import { Testimonials } from './sections/testimonials/testimonials';

/** Page shell: renders the sections in order from the content constants. */
@Component({
  selector: 'app-root',
  imports: [SiteHeader, Hero, FeatureBlock, ServiceCard, Testimonials, Gallery, SiteFooter],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly features = FEATURES;
  protected readonly services = SERVICES;
}
