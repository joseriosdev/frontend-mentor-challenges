import { Component } from '@angular/core';
import { SiteHeader } from './layout/site-header/site-header';
import { Hero } from './sections/hero/hero';

@Component({
  selector: 'app-root',
  imports: [SiteHeader, Hero],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
