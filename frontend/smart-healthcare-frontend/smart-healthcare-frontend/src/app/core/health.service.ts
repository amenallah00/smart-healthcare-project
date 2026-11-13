import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from './config';
import { HealthMap } from './models';

/** Etat des 4 microservices, rafraichi toutes les 8 s via l'orchestrateur. */
@Injectable({ providedIn: 'root' })
export class HealthService {
  private http = inject(HttpClient);
  readonly status = signal<HealthMap>({});
  readonly gatewayUp = signal(true);

  constructor() {
    this.refresh();
    setInterval(() => this.refresh(), 8000);
  }

  refresh(): void {
    this.http.get<HealthMap>(`${API_URL}/api/orchestrator/workflow/health`).subscribe({
      next: (h) => { this.status.set(h); this.gatewayUp.set(true); },
      error: () => { this.status.set({}); this.gatewayUp.set(false); },
    });
  }

  upCount(): number { return Object.values(this.status()).filter((s) => s === 'UP').length; }
}
