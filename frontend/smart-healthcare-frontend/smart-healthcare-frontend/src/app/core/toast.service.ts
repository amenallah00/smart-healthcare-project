import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; kind: 'info' | 'success' | 'error' | 'warn'; title: string; message?: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  show(kind: Toast['kind'], title: string, message?: string, ttl = 5000): void {
    const t: Toast = { id: ++this.seq, kind, title, message };
    this.toasts.update((l) => [...l, t].slice(-5));
    if (ttl > 0) setTimeout(() => this.dismiss(t.id), ttl);
  }
  success(title: string, message?: string) { this.show('success', title, message); }
  error(title: string, message?: string) { this.show('error', title, message, 8000); }
  warn(title: string, message?: string) { this.show('warn', title, message, 7000); }
  info(title: string, message?: string) { this.show('info', title, message); }
  dismiss(id: number): void { this.toasts.update((l) => l.filter((t) => t.id !== id)); }
}
