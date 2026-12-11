import { Component } from '@angular/core';
import { FEATURES, SERVICES } from './core/content';
import { SiteHeader } from './layout/site-header/site-header';
import { FeatureBlock } from './sections/feature-block/feature-block';
import { Hero } from './sections/hero/hero';
import { ServiceCard } from './sections/service-card/service-card';

/** Page shell: renders the sections in order from the content constants. */
@Component({
  selector: 'app-root',
  imports: [SiteHeader, Hero, FeatureBlock, ServiceCard],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly features = FEATURES;
  protected readonly services = SERVICES;
}
