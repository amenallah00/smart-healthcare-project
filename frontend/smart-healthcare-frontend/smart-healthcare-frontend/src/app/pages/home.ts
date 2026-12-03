import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, interval, of, startWith, switchMap } from 'rxjs';
import { DashboardService } from '../core/dashboard.service';
import { HealthService } from '../core/health.service';
import { Fiche, Statistiques } from '../core/models';
import { WorkflowService } from '../core/workflow.service';
import { RISK_COLOR, RISK_ORDER } from '../core/util';
import { Avatar, CountUp, Donut, Icon, Segment } from '../ui/components';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe, Icon, CountUp, Donut, Avatar],
  template: `
    <section class="hero">
      <div class="row" style="margin-bottom: 0.6rem">
        <span class="pill" style="background: rgba(255,255,255,0.2); color:#fff; font-size:0.75rem; letter-spacing:0.04em">PLATEFORME SANTÉ CONNECTÉE · SMARTHEALTHCARE</span>
      </div>
      <h1>Plateforme Intelligente d'Hôpital Connecté & Soins à Domicile</h1>
      <p>Architecture microservices interopérables (SOAP, REST, GraphQL, gRPC) pour la surveillance des patients et la prise en charge d'urgence en temps réel.</p>
      <div class="row mt">
        <a class="btn" style="background: #ffffff; color: #ea580c; box-shadow: 0 4px 14px rgba(0,0,0,0.2)" routerLink="/urgences"><app-icon name="zap" /> Urgences & Télémétrie</a>
        <a class="btn" routerLink="/dashboard"><app-icon name="activity" /> Tableau de bord médical</a>
        <a class="btn" routerLink="/portail"><app-icon name="calendar" /> Portail Patient</a>
      </div>
    </section>

    <div class="grid g4 mt">
      <div class="card kpi hover-lift"><span class="ico" style="background:linear-gradient(135deg,#0c0c0f,#f59e0b)"><app-icon name="user" [size]="22" /></span>
        <div><div class="n"><app-count [value]="stats()?.totalPatients ?? 0" /></div><div class="muted small">patients suivis</div></div></div>
      <div class="card kpi hover-lift"><span class="ico" style="background:linear-gradient(135deg,#f43f5e,#be123c)"><app-icon name="alert" [size]="22" /></span>
        <div><div class="n"><app-count [value]="stats()?.alertesNonTraitees ?? 0" /></div><div class="muted small">alertes non traitées</div></div></div>
      <div class="card kpi hover-lift"><span class="ico" style="background:linear-gradient(135deg,#0c0c0f,#d97706)"><app-icon name="zap" [size]="22" /></span>
        <div><div class="n"><app-count [value]="wf.executions().length" /></div><div class="muted small">workflows exécutés</div></div></div>
      <div class="card kpi hover-lift"><span class="ico" style="background:linear-gradient(135deg,#f59e0b,#ea580c)"><app-icon name="shield" [size]="22" /></span>
        <div><div class="n"><app-count [value]="health.upCount()" />/7</div><div class="muted small">services en ligne</div></div></div>
    </div>

    <div class="grid g-side mt">
      <div class="card">
        <div class="card-head"><h2>Processus d'urgence orchestré</h2><span class="spacer"></span><a class="btn ghost sm" routerLink="/urgences">Ouvrir</a></div>
        <div class="pipeline">
          @for (s of flow; track s.proto; let i = $index) {
            <div class="stage success" style="cursor:default">
              <div class="top"><span class="pill proto p-{{ s.proto }}">{{ s.proto }}</span><span class="st">étape {{ i + 1 }}</span></div>
              <b>{{ s.title }}</b><div class="muted small">{{ s.desc }}</div>
            </div>
            @if (i < flow.length - 1) { <span class="link on"></span> }
          }
        </div>
        <div class="divider"></div>
        <h3>Dernières exécutions</h3>
        <div class="col mt-s">
          @for (e of lastRuns(); track e.id) {
            <div class="row">
              <app-avatar [name]="e.alert.patientId" [size]="32" />
              <div><b>{{ e.alert.type }}</b> <span class="muted small">· {{ e.alert.patientId }} · {{ e.startedAt | date: 'HH:mm:ss' }}</span></div>
              <span class="spacer"></span>
              <span class="pill sev-{{ e.alert.severity }}">{{ e.alert.severity }}</span>
              <span class="pill st-{{ e.status }}">{{ e.status }}</span>
            </div>
          } @empty { <div class="empty">Aucune exécution pour l'instant.<br /><span class="small">Lancez une simulation depuis « Urgences temps réel ».</span></div> }
        </div>
      </div>

      <div class="col">
        <div class="card">
          <div class="card-head"><h2>Risque des patients</h2><span class="pill p-GraphQL proto">GraphQL</span></div>
          @if (stats(); as st) {
            <div class="row" style="justify-content:center; gap:1.5rem">
              <app-donut [segments]="segments()" [size]="170" centerLabel="patients" />
              <div class="col">
                @for (s of segments(); track s.label) { <div class="row small"><i style="width:10px;height:10px;border-radius:3px;display:inline-block" [style.background]="s.color"></i>{{ s.label }} <b>{{ s.value }}</b></div> }
              </div>
            </div>
          } @else { <div class="skeleton"></div> }
        </div>
        <div class="card">
          <div class="card-head"><h2>Services</h2></div>
          @for (s of services; track s.key) {
            <div class="row" style="padding:.4rem 0">
              <span class="pill proto p-{{ s.proto }}">{{ s.proto }}</span><span>{{ s.label }}</span><span class="spacer"></span>
              <span class="pill st-{{ health.status()[s.key] ?? 'DOWN' }}">{{ health.status()[s.key] ?? 'DOWN' }}</span>
            </div>
          }
        </div>
      </div>
    </div>

    @if (fiches().length) {
      <div class="card mt">
        <div class="card-head"><h2>Dernières fiches d'intervention</h2></div>
        <div class="grid g3">
          @for (f of fiches(); track f.id) {
            <div class="card flat">
              <div class="row"><app-avatar [name]="f.patient.nomComplet" [size]="36" /><div><b>{{ f.patient.nomComplet }}</b><div class="muted small">{{ f.patient.service }}</div></div></div>
              <div class="row mt-s"><span class="pill sev-{{ f.gravite }}">{{ f.alerteType }}</span>@if (f.ambulanceDispatchee) { <span class="pill r-CRITIQUE">🚑 {{ f.ambulanceEta }} min</span> }</div>
              <div class="muted small mt-s">{{ f.creeLe | date: 'dd/MM HH:mm' }}</div>
            </div>
          }
        </div>
      </div>
    }`,
})
export class Home {
  wf = inject(WorkflowService);
  health = inject(HealthService);
  private dash = inject(DashboardService);
  private destroyRef = inject(DestroyRef);

  stats = signal<Statistiques | null>(null);
  fiches = signal<Fiche[]>([]);
  lastRuns = computed(() => this.wf.executions().slice(0, 4));
  segments = computed<Segment[]>(() => {
    const st = this.stats();
    if (!st) return [];
    return RISK_ORDER.map((r) => ({ label: r, value: st.parNiveauRisque.find((c) => c.libelle === r)?.nombre ?? 0, color: RISK_COLOR[r] })).filter((s) => s.value > 0);
  });

  flow = [
    { proto: 'gRPC', title: 'Alerte capteur', desc: 'Constante critique reçue en temps réel' },
    { proto: 'SOAP', title: 'Droits CNAM', desc: 'Vérification + feuille de soins certifiée' },
    { proto: 'REST', title: 'Prise en charge', desc: 'Créneau d\'urgence / ambulance' },
    { proto: 'GraphQL', title: 'Fiche consolidée', desc: 'Affichée au médecin de garde' },
  ];
  services = [
    { key: 'soap-insurance', proto: 'SOAP', label: 'Dossier patient & assurance' },
    { key: 'rest-portal', proto: 'REST', label: 'Portail patient & RDV' },
    { key: 'graphql-dashboard', proto: 'GraphQL', label: 'Tableau de bord médical' },
    { key: 'grpc-telemetry', proto: 'gRPC', label: 'Télémétrie & alertes' },
    { key: 'notifications', proto: 'REST', label: 'Notifications multi-canaux (:8088)' },
    { key: 'teleconsultation', proto: 'REST', label: 'Téléconsultation WebRTC/SSE (:8089)' },
    { key: 'clinical-triage', proto: 'REST', label: 'Triage clinique NEWS2 (:8090)' },
  ];

  constructor() {
    interval(8000).pipe(
      startWith(0),
      switchMap(() => this.dash.statistiques().pipe(catchError(() => of(null)))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((s) => { if (s) this.stats.set(s); });
    interval(8000).pipe(
      startWith(0),
      switchMap(() => this.dash.fiches(3).pipe(catchError(() => of([] as Fiche[])))),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((f) => this.fiches.set(f));
  }
}
