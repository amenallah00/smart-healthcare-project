import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<'light' | 'dark'>('light');

  constructor() {
    let saved: string | null = null;
    try { saved = localStorage.getItem('sh-theme'); } catch { /* stockage indisponible */ }
    const prefersDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
    this.apply((saved as 'light' | 'dark' | null) ?? (prefersDark ? 'dark' : 'light'));
  }

  toggle(): void { this.apply(this.theme() === 'light' ? 'dark' : 'light'); }

  private apply(t: 'light' | 'dark'): void {
    this.theme.set(t);
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('sh-theme', t); } catch { /* ignore */ }
  }
}
