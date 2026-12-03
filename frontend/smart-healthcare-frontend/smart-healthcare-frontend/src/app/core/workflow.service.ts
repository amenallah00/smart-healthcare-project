import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from './config';
import { AlertEvent, Vitals, WorkflowExecution } from './models';
import { ToastService } from './toast.service';
import { beep } from './util';

/**
 * Orchestrateur (Partie A) + passerelle gRPC/telemetrie, via la gateway : /api/orchestrator/workflow/**
 * Le flux SSE pousse en direct les alertes gRPC et l'avancement des workflows.
 */
@Injectable({ providedIn: 'root' })
export class WorkflowService {
  private http = inject(HttpClient);
  private base = `${API_URL}/api/orchestrator/workflow`;
  private toast = inject(ToastService);
  private source?: EventSource;
  /** Alertes recues depuis la derniere visite de la page Urgences (pastille rouge du menu). */
  readonly unread = signal(0);

  readonly connected = signal(false);
  readonly alerts = signal<AlertEvent[]>([]);
  readonly executions = signal<WorkflowExecution[]>([]);

  /** Ouvre (une seule fois) le flux temps reel. */
  connect(): void {
    if (this.source) return;
    this.loadExecutions();
    const es = new EventSource(`${this.base}/stream`);
    this.source = es;
    es.onopen = () => this.connected.set(true);
    es.onerror = () => this.connected.set(false); // EventSource se reconnecte automatiquement
    es.addEventListener('alert', (e) => {
      const a = JSON.parse((e as MessageEvent).data) as AlertEvent;
      this.alerts.update((list) => [a, ...list.filter((x) => x.alertId !== a.alertId)].slice(0, 30));
      this.unread.update((n) => n + 1);
      this.toast.show(a.severity === 'CRITICAL' ? 'error' : 'warn', `Alerte ${a.severity} - ${a.patientId}`, a.message, 9000);
      if (a.severity === 'CRITICAL') beep();
    });
    es.addEventListener('workflow', (e) => {
      const w = JSON.parse((e as MessageEvent).data) as WorkflowExecution;
      this.executions.update((list) => [w, ...list.filter((x) => x.id !== w.id)].slice(0, 30));
    });
  }

  disconnect(): void {
    this.source?.close();
    this.source = undefined;
    this.connected.set(false);
  }

  loadExecutions(): void {
    this.http.get<WorkflowExecution[]>(`${this.base}/executions`).subscribe({
      next: (l) => this.executions.set(l),
      error: () => undefined,
    });
  }

  trigger(body: { patientId: string; type: string; severity: string; message?: string; measuredValue?: number; unit?: string }): Observable<WorkflowExecution> {
    return this.http.post<WorkflowExecution>(`${this.base}/emergency`, body);
  }

  latestVitals(patientId: string): Observable<Vitals> {
    return this.http.get<Vitals>(`${this.base}/telemetry/${patientId}/latest`);
  }

  recentAlerts(patientId = '', limit = 20): Observable<AlertEvent[]> {
    return this.http.get<AlertEvent[]>(`${this.base}/telemetry/alerts`, { params: { patientId, limit } });
  }

  getNotifications(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/notifications`);
  }

  acknowledge(id: string, body: { status: 'IN_PROGRESS' | 'CLOSED'; doctorName: string; medicalNotes?: string }): Observable<WorkflowExecution> {
    return this.http.post<WorkflowExecution>(`${this.base}/executions/${id}/acknowledge`, body).pipe(
      tap((updated) => {
        this.executions.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
      })
    );
  }
}
