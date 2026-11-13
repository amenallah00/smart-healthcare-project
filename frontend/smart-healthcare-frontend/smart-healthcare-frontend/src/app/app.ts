import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HealthService } from './core/health.service';
import { ThemeService } from './core/theme.service';
import { WorkflowService } from './core/workflow.service';
import { Icon, ToastHost } from './ui/components';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, ToastHost],
  template: `
    <div class="app" [class.collapsed]="collapsed()">
      <aside class="side">
        <div class="brand"><span class="logo"><app-icon name="heart" [size]="20" /></span><span>Smart Healthcare</span></div>
        @for (n of nav; track n.path) {
          <a class="nav-link" [routerLink]="n.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: n.path === '/' }" [title]="n.label">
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
          <div class="health" title="État des microservices">
            @for (s of services; track s.key) {
              <span class="hp" [class.up]="health.status()[s.key] === 'UP'" [title]="s.full"><i></i>{{ s.short }}</span>
            }
          </div>
          <button class="icon-btn" (click)="goAlerts()" title="Alertes en direct"><app-icon name="bell" />@if (wf.unread() > 0) { <span class="count">{{ wf.unread() }}</span> }</button>
          <button class="icon-btn" (click)="theme.toggle()" [title]="theme.theme() === 'dark' ? 'Mode clair' : 'Mode sombre'"><app-icon [name]="theme.theme() === 'dark' ? 'sun' : 'moon'" /></button>
        </header>
        @if (!health.gatewayUp()) {
          <div class="alert-box err" style="margin: 1rem 1.6rem 0">
            <app-icon name="alert" /> <div><b>API Gateway injoignable.</b> Vérifiez qu'elle tourne sur le port 8085 (voir <code>core/config.ts</code>).</div>
          </div>
        }
        <main><router-outlet /></main>
      </div>
    </div>
    <app-toast-host />`,
})
export class App {
  wf = inject(WorkflowService);
  health = inject(HealthService);
  theme = inject(ThemeService);
  private router = inject(Router);
  collapsed = signal(false);
  today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  services = [
    { key: 'soap-insurance', short: 'SOAP', full: 'Dossier patient & assurance (SOAP)' },
    { key: 'rest-portal', short: 'REST', full: 'Portail patient (REST)' },
    { key: 'graphql-dashboard', short: 'GraphQL', full: 'Tableau de bord médical (GraphQL)' },
    { key: 'grpc-telemetry', short: 'gRPC', full: 'Télémétrie (gRPC)' },
  ];
  nav = [
    { path: '/', label: 'Supervision', icon: 'home' },
    { path: '/dashboard', label: 'Tableau de bord médical', icon: 'activity' },
    { path: '/portail', label: 'Portail patient', icon: 'calendar' },
    { path: '/assurance', label: 'Assurance CNAM', icon: 'shield' },
    { path: '/urgences', label: 'Urgences temps réel', icon: 'alert' },
  ];
  readonly liveCount = computed(() => this.wf.unread());

  constructor() { this.wf.connect(); }
  goAlerts(): void { void this.router.navigateByUrl('/urgences'); }
}
