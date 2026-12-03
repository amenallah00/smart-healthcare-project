import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { API_URL } from '../core/config';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Avatar, CountUp, Icon, Overlay } from '../ui/components';

interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: 'ROLE_PATIENT' | 'ROLE_DOCTOR' | 'ROLE_ADMIN';
  patientId?: string | null;
  active: boolean;
  approved: boolean;
}

interface AuditLog {
  id: number;
  username: string;
  role?: string;
  action: string;
  status: string;
  detail: string;
  timestamp: string;
}

interface AlertThresholds {
  hrHigh: number;
  hrCritical: number;
  spo2High: number;
  spo2Critical: number;
  tempHigh: number;
  sysHigh: number;
}

interface MetricsResponse {
  totalExecutions: number;
  completedCount: number;
  partialCount: number;
  failedCount: number;
  successRatePct: number;
  avgLatencyMs: Record<string, number>;
  services: Record<string, string>;
}

type AdminTab = 'users' | 'thresholds' | 'audit';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, DatePipe, Icon, Avatar, CountUp, Overlay],
  template: `
    <div class="page-head">
      <div>
        <h1>Administration & Supervision</h1>
        <p class="sub">Gestion des utilisateurs, seuils gRPC dynamiques, journal d'audit et métriques microservices</p>
      </div>
      <span class="spacer"></span>
      <button class="btn sm" (click)="openNewUser()">+ Nouvel utilisateur</button>
    </div>

    <div class="seg">
      <button [class.on]="tab() === 'users'" (click)="tab.set('users')"><app-icon name="user" [size]="16" /> Utilisateurs & Rôles <span class="pill" style="background:#f59e0b;color:#0c0c0f">{{ users().length }}</span></button>
      <button [class.on]="tab() === 'thresholds'" (click)="tab.set('thresholds')"><app-icon name="zap" [size]="16" /> Seuils gRPC</button>
      <button [class.on]="tab() === 'audit'" (click)="tab.set('audit'); loadAudit(); loadMetrics()"><app-icon name="activity" [size]="16" /> Audit & Métriques</button>
    </div>

    <div class="mt">
      @switch (tab()) {
        @case ('users') {
          <div class="card pad0">
            <div style="padding:1.1rem 1.4rem; display:flex; align-items:center; gap:1rem; flex-wrap:wrap; border-bottom:1px solid var(--border)">
              <input class="input" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Rechercher par nom, email ou patientId…" style="min-width:260px" />
              <span class="spacer"></span>
              @if (pendingDoctorsCount() > 0) {
                <span class="pill warn">{{ pendingDoctorsCount() }} médecin(s) en attente d'approbation</span>
              }
              <button class="icon-btn" (click)="loadUsers()" title="Rafraîchir"><app-icon name="refresh" /></button>
            </div>
            <table>
              <thead>
                <tr><th>Utilisateur</th><th>Email</th><th>Rôle</th><th>Patient ID</th><th>Statut</th><th>Actions</th></tr>
              </thead>
              <tbody>
                @for (u of filteredUsers(); track u.id) {
                  <tr>
                    <td><div class="row"><app-avatar [name]="u.fullName" [size]="32" /><b>{{ u.fullName }}</b></div></td>
                    <td class="small muted">{{ u.email }}</td>
                    <td><span class="pill" [class.ok]="u.role === 'ROLE_DOCTOR'" [class.warn]="u.role === 'ROLE_ADMIN'">{{ u.role }}</span></td>
                    <td>@if (u.patientId) { <code>{{ u.patientId }}</code> } @else { <span class="muted">–</span> }</td>
                    <td>
                      <div class="row" style="gap:.35rem">
                        <span class="pill" [class.ok]="u.active" [class.bad]="!u.active">{{ u.active ? 'Actif' : 'Désactivé' }}</span>
                        @if (!u.approved) { <span class="pill warn">En attente</span> }
                      </div>
                    </td>
                    <td>
                      <div class="row" style="gap:.4rem">
                        @if (!u.approved) {
                          <button class="btn sm" (click)="approveUser(u)">Approuver</button>
                        }
                        <button class="btn soft sm" (click)="toggleActive(u)">{{ u.active ? 'Désactiver' : 'Activer' }}</button>
                        <button class="btn soft sm" (click)="openEdit(u)">Modifier</button>
                        <button class="btn ghost sm" style="color:var(--danger);border-color:var(--danger)" (click)="deleteUser(u)">🗑</button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="6" class="empty">Aucun utilisateur trouvé.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }

        @case ('thresholds') {
          <div class="card">
            <div class="card-head">
              <h2>Paramétrage des seuils d'alerte gRPC</h2>
              <span class="pill proto p-gRPC">gRPC</span>
              <span class="spacer"></span>
              <span class="muted small">Mise à jour à chaud sans redémarrage</span>
            </div>
            <div class="grid g3">
              <label class="field">FC élevée (Tachycardie · bpm)<input type="number" [(ngModel)]="thresholds.hrHigh" /></label>
              <label class="field">FC critique (Crise cardiaque · bpm)<input type="number" [(ngModel)]="thresholds.hrCritical" /></label>
              <label class="field">SpO₂ alerte (Hypoxémie · %)<input type="number" [(ngModel)]="thresholds.spo2High" /></label>
              <label class="field">SpO₂ critique (Détresse · %)<input type="number" [(ngModel)]="thresholds.spo2Critical" /></label>
              <label class="field">Température élevée (°C)<input type="number" step="0.1" [(ngModel)]="thresholds.tempHigh" /></label>
              <label class="field">Tension systolique élevée (mmHg)<input type="number" [(ngModel)]="thresholds.sysHigh" /></label>
            </div>
            <div class="row mt">
              <button class="btn" [disabled]="savingThresholds()" (click)="saveThresholds()">
                @if (savingThresholds()) { <span class="spinner"></span> } Enregistrer les seuils
              </button>
            </div>
          </div>
        }

        @case ('audit') {
          @if (metrics(); as m) {
            <div class="grid g4">
              <div class="card kpi"><span class="ico" style="background:linear-gradient(135deg,#0c0c0f,#d97706)"><app-icon name="zap" [size]="22" /></span>
                <div><div class="n"><app-count [value]="m.totalExecutions" /></div><div class="muted small">workflows exécutés</div></div></div>
              <div class="card kpi"><span class="ico" style="background:linear-gradient(135deg,#10b981,#059669)"><app-icon name="check" [size]="22" /></span>
                <div><div class="n">{{ m.successRatePct }}%</div><div class="muted small">taux de succès</div></div></div>
              <div class="card kpi"><span class="ico" style="background:linear-gradient(135deg,#f59e0b,#ea580c)"><app-icon name="activity" [size]="22" /></span>
                <div><div class="n">{{ m.avgLatencyMs['gRPC'] ?? 0 }} ms</div><div class="muted small">latence moy. gRPC</div></div></div>
              <div class="card kpi"><span class="ico" style="background:linear-gradient(135deg,#e11d48,#ea580c)"><app-icon name="shield" [size]="22" /></span>
                <div><div class="n"><app-count [value]="auditLogs().length" /></div><div class="muted small">événements d'audit</div></div></div>
            </div>

            <div class="card mt">
              <div class="card-head"><h2>Latence moyenne des appels microservices</h2></div>
              <div class="grid g4">
                @for (p of protos; track p) {
                  <div class="tile">
                    <div class="lbl">{{ p }}</div>
                    <div class="val">{{ m.avgLatencyMs[p] ?? 0 }} <span class="unit">ms</span></div>
                  </div>
                }
              </div>
            </div>
          }

          <div class="card pad0 mt">
            <div style="padding:1.1rem 1.4rem; display:flex; align-items:center; border-bottom:1px solid var(--border)">
              <h2 style="margin:0">Journal d'audit des connexions & actions</h2>
              <span class="spacer"></span>
              <button class="icon-btn" (click)="loadAudit(); loadMetrics()" title="Rafraîchir"><app-icon name="refresh" /></button>
            </div>
            <table>
              <thead><tr><th>Date</th><th>Utilisateur</th><th>Rôle</th><th>Action</th><th>Statut</th><th>Détail</th></tr></thead>
              <tbody>
                @for (a of auditLogs(); track a.id) {
                  <tr>
                    <td class="small">{{ a.timestamp | date: 'dd/MM HH:mm:ss' }}</td>
                    <td><b>{{ a.username }}</b></td>
                    <td class="small muted">{{ a.role || '–' }}</td>
                    <td><code>{{ a.action }}</code></td>
                    <td><span class="pill" [class.ok]="a.status === 'SUCCESS'" [class.bad]="a.status !== 'SUCCESS'">{{ a.status }}</span></td>
                    <td class="small muted">{{ a.detail }}</td>
                  </tr>
                } @empty { <tr><td colspan="6" class="empty">Aucun événement enregistré.</td></tr> }
              </tbody>
            </table>
          </div>
        }
      }
    </div>

    <!-- Modal Edition / Création Utilisateur -->
    <app-overlay kind="modal" [open]="userModalOpen()" (closed)="userModalOpen.set(false)">
      <h2>{{ editingUser() ? "Modifier l'utilisateur" : "Nouvel utilisateur" }}</h2>
      <div class="grid g2 mt">
        <label class="field">Nom complet<input [(ngModel)]="formFullName" name="formFullName" /></label>
        @if (!editingUser()) {
          <label class="field">Email<input type="email" [(ngModel)]="formEmail" name="formEmail" /></label>
          <label class="field">Mot de passe<input type="password" [(ngModel)]="formPassword" name="formPassword" /></label>
        }
        <label class="field">Rôle
          <select [(ngModel)]="formRole" name="formRole">
            <option value="ROLE_PATIENT">Patient (ROLE_PATIENT)</option>
            <option value="ROLE_DOCTOR">Médecin (ROLE_DOCTOR)</option>
            <option value="ROLE_ADMIN">Administrateur (ROLE_ADMIN)</option>
          </select>
        </label>
        <label class="field">Patient ID (si patient)<input [(ngModel)]="formPatientId" name="formPatientId" placeholder="ex. PAT-001" /></label>
      </div>
      <div class="row mt" style="justify-content:flex-end">
        <button class="btn soft" (click)="userModalOpen.set(false)">Annuler</button>
        <button class="btn" (click)="saveUser()">Enregistrer</button>
      </div>
    </app-overlay>
  `,
})
export class Admin {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  tab = signal<AdminTab>('users');
  users = signal<AdminUser[]>([]);
  search = signal('');
  auditLogs = signal<AuditLog[]>([]);
  metrics = signal<MetricsResponse | null>(null);
  protos = ['gRPC', 'SOAP', 'REST', 'GraphQL'];

  thresholds: AlertThresholds = { hrHigh: 120, hrCritical: 150, spo2High: 90, spo2Critical: 85, tempHigh: 39.5, sysHigh: 180 };
  savingThresholds = signal(false);

  userModalOpen = signal(false);
  editingUser = signal<AdminUser | null>(null);
  formFullName = '';
  formEmail = '';
  formPassword = '';
  formRole: 'ROLE_PATIENT' | 'ROLE_DOCTOR' | 'ROLE_ADMIN' = 'ROLE_PATIENT';
  formPatientId = '';

  filteredUsers = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.users();
    return this.users().filter((u) => `${u.fullName} ${u.email} ${u.patientId ?? ''} ${u.role}`.toLowerCase().includes(q));
  });
  pendingDoctorsCount = computed(() => this.users().filter((u) => !u.approved).length);

  constructor() {
    this.loadUsers();
    this.loadThresholds();
  }

  loadUsers(): void {
    this.http.get<AdminUser[]>(`${API_URL}/api/portal/auth/users`).subscribe({
      next: (u) => this.users.set(u),
      error: () => this.toast.error('Impossible de charger les utilisateurs'),
    });
  }

  loadThresholds(): void {
    this.http.get<AlertThresholds>(`${API_URL}/api/orchestrator/workflow/thresholds`).subscribe({
      next: (t) => (this.thresholds = t),
      error: () => undefined,
    });
  }

  saveThresholds(): void {
    this.savingThresholds.set(true);
    this.http.put<AlertThresholds>(`${API_URL}/api/orchestrator/workflow/thresholds`, this.thresholds).subscribe({
      next: (t) => {
        this.thresholds = t;
        this.savingThresholds.set(false);
        this.toast.success('Seuils gRPC mis à jour', 'Appliqué sans redémarrage');
      },
      error: () => { this.savingThresholds.set(false); this.toast.error('Erreur lors de la sauvegarde'); },
    });
  }

  loadAudit(): void {
    this.http.get<AuditLog[]>(`${API_URL}/api/portal/auth/audit`).subscribe({
      next: (l) => this.auditLogs.set(l),
      error: () => undefined,
    });
  }

  loadMetrics(): void {
    this.http.get<MetricsResponse>(`${API_URL}/api/orchestrator/workflow/metrics`).subscribe({
      next: (m) => this.metrics.set(m),
      error: () => undefined,
    });
  }

  approveUser(u: AdminUser): void {
    this.http.put<AdminUser>(`${API_URL}/api/portal/auth/users/${u.id}`, { approved: true, active: true }).subscribe({
      next: (saved) => {
        this.users.update((l) => l.map((x) => (x.id === saved.id ? saved : x)));
        this.toast.success('Compte approuvé', saved.fullName);
      },
    });
  }

  toggleActive(u: AdminUser): void {
    this.http.put<AdminUser>(`${API_URL}/api/portal/auth/users/${u.id}`, { active: !u.active }).subscribe({
      next: (saved) => {
        this.users.update((l) => l.map((x) => (x.id === saved.id ? saved : x)));
        this.toast.info(saved.active ? 'Compte activé' : 'Compte désactivé', saved.fullName);
      },
    });
  }

  openNewUser(): void {
    this.editingUser.set(null);
    this.formFullName = '';
    this.formEmail = '';
    this.formPassword = '';
    this.formRole = 'ROLE_PATIENT';
    this.formPatientId = '';
    this.userModalOpen.set(true);
  }

  openEdit(u: AdminUser): void {
    this.editingUser.set(u);
    this.formFullName = u.fullName;
    this.formRole = u.role;
    this.formPatientId = u.patientId ?? '';
    this.userModalOpen.set(true);
  }

  saveUser(): void {
    const ed = this.editingUser();
    if (ed) {
      this.http.put<AdminUser>(`${API_URL}/api/portal/auth/users/${ed.id}`, {
        fullName: this.formFullName,
        role: this.formRole,
        patientId: this.formPatientId,
      }).subscribe({
        next: (saved) => {
          this.users.update((l) => l.map((x) => (x.id === saved.id ? saved : x)));
          this.userModalOpen.set(false);
          this.toast.success('Utilisateur mis à jour', saved.fullName);
        },
      });
    } else {
      this.auth.register({
        email: this.formEmail,
        password: this.formPassword,
        fullName: this.formFullName,
        role: this.formRole,
        patientId: this.formRole === 'ROLE_PATIENT' ? this.formPatientId : undefined,
      }).subscribe({
        next: () => {
          this.userModalOpen.set(false);
          this.loadUsers();
          this.toast.success('Utilisateur créé', this.formFullName);
        },
        error: (e) => this.toast.error('Erreur', e.error?.message || e.message),
      });
    }
  }

  deleteUser(u: AdminUser): void {
    this.http.delete(`${API_URL}/api/portal/auth/users/${u.id}`).subscribe({
      next: () => {
        this.users.update((l) => l.filter((x) => x.id !== u.id));
        this.toast.info('Utilisateur supprimé', u.email);
      },
    });
  }
}
