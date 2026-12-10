import { Component } from '@angular/core';
import { ThemeToggle } from './components/theme-toggle/theme-toggle';

@Component({
  selector: 'app-root',
  imports: [ThemeToggle],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
