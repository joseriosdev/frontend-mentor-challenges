import { Component } from '@angular/core';
import { NAV_LINKS } from '../../core/content';
import { Logo } from '../../shared/logo/logo';

@Component({
  selector: 'app-site-footer',
  imports: [Logo],
  styleUrl: './site-footer.scss',
  templateUrl: './site-footer.html',
})
export class SiteFooter {
  /** the header links without Contact (the footer is the contact section) */
  protected readonly links = NAV_LINKS.filter((link) => link.href !== '#contact');
}
