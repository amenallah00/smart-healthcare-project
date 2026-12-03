import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, filter, forkJoin, of } from 'rxjs';
import { HealthService } from './core/health.service';
import { PortalService } from './core/portal.service';
import { ExtendedServices } from './core/extended.service';
import { ThemeService } from './core/theme.service';
import { WorkflowService } from './core/workflow.service';
import { AuthService } from './core/auth.service';
import { ToastService } from './core/toast.service';
import { Icon, Overlay, ToastHost } from './ui/components';

interface NotificationItem {
  id: string;
  channel: 'SMS' | 'EMAIL' | 'WEBHOOK' | string;
  severity: string;
  recipient: string;
  subject: string;
  content: string;
  timestamp: string;
  readFlag?: boolean;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe, Icon, Overlay, ToastHost],
  template: `
    @if (isPublicPage()) {
      <main class="public-layout">
        <router-outlet />
      </main>
    } @else {
      <div class="app" [class.collapsed]="collapsed()">
        <aside class="side">
          <a class="brand" routerLink="/" title="Retour à l'accueil public">
            <span class="logo"><app-icon name="heart" [size]="20" /></span>
            <span>Smart Healthcare</span>
          </a>

          <div class="user-profile-badge">
            <span class="user-avatar">{{ auth.isDoctor() ? '👨‍⚕️' : auth.isAdmin() ? '🛡️' : '🧑' }}</span>
            <div class="user-details">
              <span class="u-name">{{ auth.currentUser()?.fullName }}</span>
              <span class="u-role">{{ auth.isDoctor() ? 'Médecin' : auth.isAdmin() ? 'Admin' : 'Patient' }}</span>
            </div>
          </div>

          @for (n of visibleNav(); track n.path) {
            <a class="nav-link" [routerLink]="n.path" routerLinkActive="active" [title]="n.label">
              <app-icon [name]="n.icon" [size]="20" /><span class="label">{{ n.label }}</span>
              @if (n.path === '/urgences' && wf.unread() > 0) { <span class="dot-badge">{{ wf.unread() }}</span> }
            </a>
          }
          <div class="side-foot">
            <app-icon name="activity" [size]="16" />
            <span class="txt">{{ wf.connected() ? 'Flux temps réel actif' : 'Flux temps réel hors ligne' }}</span>
          </div>
        </aside>

        <div class="wrap">
          <header class="topbar">
            <button class="icon-btn" (click)="collapsed.set(!collapsed())" aria-label="Menu"><app-icon name="menu" /></button>
            <span class="muted small">{{ today }}</span>
            <span class="spacer"></span>
            <a class="btn soft sm" routerLink="/" title="Voir la page d'accueil">Accueil</a>
            <div class="health" title="État des microservices">
              @for (s of services; track s.key) {
                <span class="hp" [class.up]="health.status()[s.key] === 'UP'" [title]="s.full"><i></i>{{ s.short }}</span>
              }
            </div>
            <button class="icon-btn" (click)="openNotifCenter()" title="Centre de notifications">
              <app-icon name="bell" />
              @if (totalUnreadNotifs() > 0) { <span class="count">{{ totalUnreadNotifs() }}</span> }
            </button>
            <button class="icon-btn" (click)="theme.toggle()" [title]="theme.theme() === 'dark' ? 'Mode clair' : 'Mode sombre'"><app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" /></button>
            <button class="icon-btn logout-btn" (click)="logout()" title="Déconnexion"><app-icon name="x" /></button>
          </header>
          @if (!health.gatewayUp()) {
            <div class="alert-box err" style="margin: 1rem 1.6rem 0">
              <app-icon name="alert" /> <div><b>API Gateway injoignable.</b> Vérifiez qu'elle tourne sur le port 8085 (voir <code>core/config.ts</code>).</div>
            </div>
          }
          <main><router-outlet /></main>
        </div>
      </div>

      <!-- ===================== Centre de notifications (Cloche) ===================== -->
      <app-overlay kind="modal" [open]="notifOpen()" (closed)="notifOpen.set(false)">
        <div class="row" style="justify-content:space-between; margin-bottom:1rem">
          <div>
            <h2>Centre de notifications</h2>
            <div class="muted small">Alertes multi-canaux & rappels automatiques 24h</div>
          </div>
          <div class="row" style="gap:.4rem">
            <button class="btn soft sm" (click)="markAllRead()">Tout marquer lu</button>
            @if (!auth.isPatient()) {
              <button class="btn sm" (click)="notifOpen.set(false); goAlerts()">Urgences →</button>
            }
          </div>
        </div>

        <div class="row" style="gap:.45rem; margin-bottom:1rem">
          @for (ch of notifChannels; track ch) {
            <button class="chip" [class.on]="notifFilter() === ch" (click)="notifFilter.set(ch)">{{ ch === 'ALL' ? 'Tous' : ch }}</button>
          }
          <span class="spacer"></span>
          <button class="chip" [class.on]="onlyUnread()" (click)="onlyUnread.set(!onlyUnread())">Non lues seulement</button>
        </div>

        <div class="notif-scroll">
          @for (n of filteredNotifs(); track n.id) {
            <div class="notif-item" [class.unread]="!isNotifRead(n.id)" (click)="markRead(n.id)">
              <div class="row">
                <span class="pill proto" [class.p-gRPC]="n.channel === 'SMS'" [class.p-REST]="n.channel === 'EMAIL'" [class.p-GraphQL]="n.channel === 'WEBHOOK'">{{ n.channel }}</span>
                <span class="pill sev-{{ n.severity }}">{{ n.severity }}</span>
                @if (!isNotifRead(n.id)) { <span class="pill warn">Non lu</span> } @else { <span class="pill ok">Lu</span> }
                <span class="spacer"></span>
                <span class="muted tiny">{{ n.timestamp | date: 'dd/MM HH:mm' }}</span>
              </div>
              <div class="mt-s"><b>{{ n.subject }}</b> <span class="muted small">→ {{ n.recipient }}</span></div>
              <div class="small muted mt-s">{{ n.content }}</div>
            </div>
          } @empty {
            <div class="empty">Aucune notification correspondante.</div>
          }
        </div>
      </app-overlay>
    }
    <app-toast-host />`,
  styles: [`
    .user-profile-badge {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.6rem 0.8rem;
      margin: 0.5rem 0.6rem 1rem;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 0.75rem;
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .user-avatar { font-size: 1.3rem; }
    .user-details { display: flex; flex-direction: column; overflow: hidden; }
    .u-name { font-size: 0.82rem; font-weight: 600; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; color: #fff; }
    .u-role { font-size: 0.72rem; color: #fbbf24; font-weight: 600; }
    .logout-btn:hover { color: #ef4444 !important; }
    .public-layout { min-height: 100vh; display: flex; flex-direction: column; padding: 0; max-width: none; margin: 0; }
    .notif-scroll { max-height: 55vh; overflow-y: auto; display: flex; flex-direction: column; gap: 0.65rem; }
    .notif-item {
      padding: 0.9rem 1rem;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--surface);
      cursor: pointer;
      transition: all .15s;
    }
    .notif-item.unread {
      background: var(--primary-soft);
      border-left: 4px solid var(--primary);
    }
  `]
})
export class App {
  wf = inject(WorkflowService);
  health = inject(HealthService);
  theme = inject(ThemeService);
  auth = inject(AuthService);
  private portal = inject(PortalService);
  private ext = inject(ExtendedServices);
  private toast = inject(ToastService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  collapsed = signal(false);
  currentUrl = signal(this.router.url);
  today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  services = [
    { key: 'soap-insurance', short: 'SOAP', full: 'Dossier patient & assurance (SOAP)' },
    { key: 'rest-portal', short: 'REST', full: 'Portail patient (REST)' },
    { key: 'graphql-dashboard', short: 'GraphQL', full: 'Tableau de bord médical (GraphQL)' },
    { key: 'grpc-telemetry', short: 'gRPC', full: 'Télémétrie (gRPC)' },
    { key: 'notifications', short: 'NOTIF', full: 'Microservice Notifications (8088)' },
    { key: 'teleconsultation', short: 'VISIO', full: 'Microservice Téléconsultation (8089)' },
    { key: 'clinical-triage', short: 'TRIAGE', full: 'Microservice Triage NEWS2 (8090)' },
  ];
  nav = [
    { path: '/supervision', label: 'Supervision', icon: 'home', roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] },
    { path: '/dashboard', label: 'Tableau de bord médical', icon: 'activity', roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] },
    { path: '/portail', label: 'Portail patient', icon: 'calendar', roles: ['ROLE_PATIENT', 'ROLE_DOCTOR', 'ROLE_ADMIN'] },
    { path: '/assurance', label: 'Assurance CNAM', icon: 'shield', roles: ['ROLE_PATIENT', 'ROLE_DOCTOR', 'ROLE_ADMIN'] },
    { path: '/urgences', label: 'Urgences temps réel', icon: 'alert', roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] },
    { path: '/admin', label: 'Administration', icon: 'shield', roles: ['ROLE_ADMIN'] },
  ];

  // Notification Center
  notifOpen = signal(false);
  notifFilter = signal<string>('ALL');
  onlyUnread = signal(false);
  notifChannels = ['ALL', 'SMS', 'EMAIL', 'WEBHOOK'];
  notifs = signal<NotificationItem[]>([]);
  readIds = signal<Record<string, boolean>>(this.loadReadIds());

  readonly isPublicPage = computed(() => {
    const url = this.currentUrl().split('?')[0];
    return !this.auth.isAuthenticated() || url === '/' || url === '/login';
  });

  readonly visibleNav = computed(() => {
    const role = this.auth.currentRole();
    if (!role) return [];
    return this.nav.filter(n => n.roles.includes(role));
  });

  readonly filteredNotifs = computed(() => {
    const ch = this.notifFilter();
    const unreadOnly = this.onlyUnread();
    return this.notifs().filter((n) => {
      if (ch !== 'ALL' && n.channel !== ch) return false;
      if (unreadOnly && this.isNotifRead(n.id)) return false;
      return true;
    });
  });

  readonly totalUnreadNotifs = computed(() => {
    const unreadHistory = this.notifs().filter((n) => !this.isNotifRead(n.id)).length;
    return unreadHistory + (this.auth.isPatient() ? 0 : this.wf.unread());
  });

  constructor() {
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((e) => this.currentUrl.set(e.urlAfterRedirects));

    effect(() => {
      if (this.auth.isAuthenticated()) {
        this.wf.connect();
        this.refreshNotifs();
      } else {
        this.wf.disconnect();
        this.notifs.set([]);
      }
    });
  }

  openNotifCenter(): void {
    this.notifOpen.set(true);
    this.refreshNotifs();
  }

  refreshNotifs(): void {
    const patId = this.auth.isPatient() ? (this.auth.currentPatientId() ?? undefined) : undefined;
    forkJoin({
      persisted: this.ext.notifications(patId).pipe(catchError(() => of([]))),
      wfNotifs: this.auth.isPatient() ? of([]) : this.wf.getNotifications().pipe(catchError(() => of([]))),
      reminders: this.portal.reminders(patId).pipe(catchError(() => of([]))),
    }).subscribe(({ persisted, wfNotifs, reminders }) => {
      if (persisted.length > 0) {
        const mapped: NotificationItem[] = persisted.map((p) => ({
          id: p.externalId || String(p.id),
          channel: p.channel,
          severity: p.severity,
          recipient: p.recipient,
          subject: p.subject,
          content: p.content,
          timestamp: p.timestamp,
          readFlag: p.readFlag,
        }));
        const readNext = { ...this.readIds() };
        for (const m of mapped) if (m.readFlag) readNext[m.id] = true;
        this.readIds.set(readNext);
        this.notifs.set(mapped);
      } else {
        const merged: NotificationItem[] = [...reminders, ...wfNotifs];
        this.notifs.set(merged);
      }
    });
  }

  isNotifRead(id: string): boolean {
    return !!this.readIds()[id];
  }

  markRead(id: string): void {
    const next = { ...this.readIds(), [id]: true };
    this.readIds.set(next);
    localStorage.setItem('shc_read_notifs', JSON.stringify(next));
    this.ext.markNotificationRead(id).subscribe({ error: () => undefined });
  }

  markAllRead(): void {
    const next = { ...this.readIds() };
    for (const n of this.notifs()) next[n.id] = true;
    this.readIds.set(next);
    localStorage.setItem('shc_read_notifs', JSON.stringify(next));
    this.wf.unread.set(0);
    const patId = this.auth.isPatient() ? (this.auth.currentPatientId() ?? undefined) : undefined;
    this.ext.markAllNotificationsRead(patId).subscribe({ error: () => undefined });
    this.toast.info('Notifications marquées comme lues');
  }

  private loadReadIds(): Record<string, boolean> {
    try {
      const raw = localStorage.getItem('shc_read_notifs');
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/']);
  }

  goAlerts(): void { void this.router.navigateByUrl('/urgences'); }
}
