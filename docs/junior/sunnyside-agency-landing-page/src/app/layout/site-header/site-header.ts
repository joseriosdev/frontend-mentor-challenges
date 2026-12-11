import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { NAV_LINKS } from '../../core/content';
import { MenuStore } from '../../core/menu.store';
import { Logo } from '../../shared/logo/logo';

@Component({
  selector: 'app-site-header',
  imports: [Logo],
  styleUrl: './site-header.scss',
  templateUrl: './site-header.html',
  host: { '(document:keydown.escape)': 'onEscape()' },
})
export class SiteHeader {
  protected readonly menu = inject(MenuStore);
  protected readonly links = NAV_LINKS;
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected onEscape(): void {
    if (!this.menu.isOpen()) return;
    this.menu.dispatch('escape');
    // Focus returns to the control that opened the menu, so keyboard users keep their place.
    this.toggle().nativeElement.focus();
  }
}
