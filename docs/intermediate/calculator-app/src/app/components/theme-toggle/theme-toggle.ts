import { Component, inject } from '@angular/core';
import { THEMES, ThemeId, ThemeService } from '../../core/theme.service';

@Component({
  selector: 'app-theme-toggle',
  templateUrl: './theme-toggle.html',
  styleUrl: './theme-toggle.css',
})
export class ThemeToggle {
  private readonly themeService = inject(ThemeService);

  protected readonly themes = THEMES;
  protected readonly theme = this.themeService.theme;

  protected select(theme: ThemeId): void {
    this.themeService.select(theme);
  }
}
