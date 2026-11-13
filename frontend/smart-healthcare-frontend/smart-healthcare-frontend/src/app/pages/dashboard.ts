import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { DETAIL_QUERY, DashboardService, LIST_QUERY } from '../core/dashboard.service';
import { DashPatient, Fiche, NiveauRisque } from '../core/models';
import { ToastService } from '../core/toast.service';
import { Level, hrLevel, spo2Level, sysLevel, tempLevel, timeLabel } from '../core/util';
import { WorkflowService } from '../core/workflow.service';
import { Avatar, Icon, LineChart, Overlay } from '../ui/components';

type DrawerTab = 'apercu' | 'constantes' | 'soins' | 'traitements';

const PRESETS: { name: string; query: string; vars: string }[] = [
  { name: 'Patients à risque élevé', vars: '{}', query: '{\n  patients(niveauRisque: ELEVE) {\n    nomComplet\n    service\n    pathologie\n    derniereConstante { frequenceCardiaque spo2 }\n  }\n}' },
  { name: 'Fiche complète d\'un patient', vars: '{ "id": "PAT-001" }', query: 'query Fiche($id: ID!) {\n  patient(id: $id) {\n    nomComplet age service pathologie\n    constantes(limit: 3) { mesureLe frequenceCardiaque spo2 }\n    traitements { medicament posologie }\n    resumeSoins { total parType { libelle nombre } }\n  }\n}' },
  { name: 'Statistiques globales', vars: '{}', query: '{\n  statistiques {\n    totalPatients\n    alertesNonTraitees\n    parNiveauRisque { libelle nombre }\n    parService { libelle nombre }\n  }\n}' },
  { name: 'Filtrer par service + pathologie', vars: '{}', query: '{\n  patients(service: "Cardiologie", pathologie: "cardiaque") {\n    id nomComplet niveauRisque\n  }\n}' },
];

/** Service 3 (GraphQL) : filtrage dynamique, fiche consolidee en une requete, explorateur interactif. */
@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, DatePipe, RouterLink, Icon, Avatar, Overlay, LineChart],
  template: `
    <div class="page-head">
      <div><h1>Tableau de bord médical</h1><p class="sub">Dossiers patients consolidés en une seule requête GraphQL · <span class="pill proto p-GraphQL">GraphQL</span></p></div>
      <span class="spacer"></span>
      <div class="seg">
        <button [class.on]="tab() === 'patients'" (click)="tab.set('patients')"><app-icon name="user" [size]="16" /> Patients</button>
        <button [class.on]="tab() === 'explorer'" (click)="tab.set('explorer')"><app-icon name="code" [size]="16" /> Explorateur GraphQL</button>
      </div>
    </div>

    @if (tab() === 'patients') {
      <div class="card">
        <div class="row end">
          <label class="field" style="position:relative">Recherche
            <input class="search" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Nom, pathologie…" />
            <span style="position:absolute;left:.7rem;bottom:.65rem;color:var(--muted)"><app-icon name="search" [size]="16" /></span>
          </label>
          <label class="field">Service
            <select [ngModel]="service()" (ngModelChange)="service.set($event); load()">
              <option value="">Tous les services</option>
              @for (s of services(); track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </label>
          <label class="field">Pathologie (serveur)
            <input [ngModel]="pathologie()" (ngModelChange)="pathologie.set($event); load()" placeholder="ex. diabète" />
          </label>
          <div class="col" style="gap:.3rem"><span class="tiny bold muted" style="text-transform:uppercase;letter-spacing:.04em">Niveau de risque</span>
            <div class="row" style="gap:.4rem">
              @for (r of risks; track r) { <span class="chip" [class.on]="risque() === r" (click)="toggleRisk(r)">{{ r }}</span> }
            </div>
          </div>
          <span class="spacer"></span>
          <div class="seg">
            <button [class.on]="view() === 'cards'" (click)="view.set('cards')" title="Cartes"><app-icon name="grid" [size]="16" /></button>
            <button [class.on]="view() === 'table'" (click)="view.set('table')" title="Tableau"><app-icon name="list" [size]="16" /></button>
          </div>
          <button class="icon-btn" (click)="load()" title="Rafraîchir"><app-icon name="refresh" /></button>
        </div>
        @if (error()) { <div class="alert-box err mt"><app-icon name="alert" /> {{ error() }}</div> }
      </div>

      <div class="mt">
        @if (loading()) {
          <div class="grid g3"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>
        } @else if (visible().length === 0) {
          <div class="card empty"><div class="big">🔍</div>Aucun patient ne correspond aux filtres.</div>
        } @else if (view() === 'cards') {
          <div class="grid g3">
            @for (p of visible(); track p.id) {
              <div class="card hover-lift" (click)="open(p.id)">
                <div class="row">
                  <app-avatar [name]="p.nomComplet" [size]="46" />
                  <div><b>{{ p.nomComplet }}</b><div class="muted small">{{ p.age }} ans · {{ p.service }}</div></div>
                  <span class="spacer"></span><span class="pill r-{{ p.niveauRisque }}">{{ p.niveauRisque }}</span>
                </div>
                <div class="muted small mt-s">{{ p.pathologie }}</div>
                <div class="grid g2 mt-s" style="gap:.5rem">
                  <div class="tile lvl-{{ hr(p.derniereConstante?.frequenceCardiaque) }}"><div class="lbl">FC</div><div class="val">{{ p.derniereConstante?.frequenceCardiaque ?? '–' }}<span class="unit"> bpm</span></div></div>
                  <div class="tile lvl-{{ sp(p.derniereConstante?.spo2) }}"><div class="lbl">SpO₂</div><div class="val">{{ p.derniereConstante?.spo2 ?? '–' }}<span class="unit"> %</span></div></div>
                </div>
                @if (p.alertes?.length) { <div class="mt-s"><span class="pill sev-{{ p.alertes![0].gravite }}"><app-icon name="alert" [size]="12" /> {{ p.alertes![0].type }}</span></div> }
              </div>
            }
          </div>
        } @else {
          <div class="card pad0">
            <table>
              <thead><tr><th>Patient</th><th>Service</th><th>Pathologie</th><th>Risque</th><th>FC</th><th>SpO₂</th><th>Alerte</th></tr></thead>
              <tbody>
                @for (p of visible(); track p.id) {
                  <tr class="click" (click)="open(p.id)">
                    <td><div class="row"><app-avatar [name]="p.nomComplet" [size]="32" /><div><b>{{ p.nomComplet }}</b><div class="muted tiny">{{ p.age }} ans</div></div></div></td>
                    <td>{{ p.service }}</td><td>{{ p.pathologie }}</td>
                    <td><span class="pill r-{{ p.niveauRisque }}">{{ p.niveauRisque }}</span></td>
                    <td><span class="pill lvl-{{ hr(p.derniereConstante?.frequenceCardiaque) }}">{{ p.derniereConstante?.frequenceCardiaque ?? '–' }}</span></td>
                    <td><span class="pill lvl-{{ sp(p.derniereConstante?.spo2) }}">{{ p.derniereConstante?.spo2 ?? '–' }}</span></td>
                    <td>@if (p.alertes?.length) { <span class="pill sev-{{ p.alertes![0].gravite }}">{{ p.alertes![0].type }}</span> }</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <div class="card mt">
        <div class="card-head"><h2>Fiches d'intervention d'urgence</h2><span class="pill muted">générées par l'orchestrateur</span></div>
        @if (fiches().length) {
          <div class="grid g3">
            @for (f of fiches(); track f.id) {
              <div class="card flat hover-lift" (click)="open(f.patient.id)">
                <div class="row"><b>#{{ f.id }}</b><span class="pill sev-{{ f.gravite }}">{{ f.alerteType }}</span><span class="spacer"></span><span class="muted tiny">{{ f.creeLe | date: 'dd/MM HH:mm' }}</span></div>
                <div class="mt-s"><b>{{ f.patient.nomComplet }}</b></div>
                <div class="muted small">{{ f.priseEnChargeCnam === null ? 'CNAM indéterminée' : (f.priseEnChargeCnam ? '✔ droits CNAM ouverts' : '✘ droits CNAM fermés') }}</div>
                <div class="muted small">{{ f.medecinAssigne ? 'RDV : ' + f.medecinAssigne : '' }}{{ f.ambulanceDispatchee ? ' · 🚑 ' + f.ambulanceImmatriculation + ' (' + f.ambulanceEta + ' min)' : '' }}</div>
              </div>
            }
          </div>
        } @else { <div class="empty">Aucune fiche pour l'instant.<br /><a routerLink="/urgences" class="bold" style="color:var(--primary)">Déclencher une alerte →</a></div> }
      </div>
    } @else {
      <!-- ===================== Explorateur GraphQL ===================== -->
      <div class="grid g2">
        <div class="card">
          <div class="card-head"><h2>Requête</h2><span class="spacer"></span>
            <select class="input" style="min-width:0" (change)="preset($any($event.target).value)">
              <option value="">Exemples…</option>
              @for (p of presets; track p.name; let i = $index) { <option [value]="i">{{ p.name }}</option> }
            </select>
          </div>
          <textarea class="code" rows="13" [ngModel]="query()" (ngModelChange)="query.set($event)" spellcheck="false"></textarea>
          <div class="field mt-s">Variables (JSON)</div>
          <textarea class="code" rows="3" [ngModel]="vars()" (ngModelChange)="vars.set($event)" spellcheck="false"></textarea>
          <div class="row mt"><button class="btn" [disabled]="running()" (click)="run()">@if (running()) { <span class="spinner"></span> } @else { <app-icon name="play" [size]="16" /> } Exécuter</button>
            @if (runMs() >= 0) { <span class="muted small">{{ runMs() }} ms · {{ runBytes() }} octets</span> }</div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Résultat</h2></div>
          @if (runError()) { <div class="alert-box err">{{ runError() }}</div> }
          <pre class="code" style="max-height:520px">{{ result() || '// Le résultat apparaîtra ici' }}</pre>
          <p class="muted small mt-s">Astuce : demandez uniquement les champs utiles — la réponse reste légère. C'est l'intérêt de GraphQL face à REST.</p>
        </div>
      </div>
    }

    <!-- ===================== Tiroir patient ===================== -->
    <app-overlay [open]="!!selected()" (closed)="selected.set(null)">
      @if (selected(); as d) {
        <div style="padding:1.4rem 1.5rem 1rem; border-bottom:1px solid var(--border)">
          <div class="row" style="padding-right:2.5rem">
            <app-avatar [name]="d.nomComplet" [size]="56" />
            <div><h2 style="font-size:1.25rem">{{ d.nomComplet }}</h2><div class="muted">{{ d.age }} ans · {{ d.sexe === 'F' ? 'Femme' : 'Homme' }} · {{ d.id }}</div></div>
          </div>
          <div class="row mt-s"><span class="pill r-{{ d.niveauRisque }}">Risque {{ d.niveauRisque }}</span><span class="pill">{{ d.service }}</span><span class="pill">{{ d.pathologie }}</span></div>
          <div class="row mt"><a class="btn sm" [routerLink]="['/urgences']" [queryParams]="{ patient: d.id }"><app-icon name="zap" [size]="14" /> Simuler une alerte</a>
            <a class="btn soft sm" [routerLink]="['/assurance']" [queryParams]="{ patient: d.id }"><app-icon name="shield" [size]="14" /> Droits CNAM</a></div>
        </div>
        <div style="padding:1rem 1.5rem 0"><div class="seg">
          @for (t of drawerTabs; track t.key) { <button [class.on]="drawerTab() === t.key" (click)="drawerTab.set(t.key)">{{ t.label }}</button> }
        </div></div>
        <div style="padding:1rem 1.5rem 2rem">
          @switch (drawerTab()) {
            @case ('apercu') {
              <div class="grid g2" style="gap:.6rem">
                <div class="tile lvl-{{ hr(last()?.frequenceCardiaque) }}"><div class="lbl">Fréquence cardiaque</div><div class="val">{{ last()?.frequenceCardiaque ?? '–' }}<span class="unit"> bpm</span></div></div>
                <div class="tile lvl-{{ sp(last()?.spo2) }}"><div class="lbl">SpO₂</div><div class="val">{{ last()?.spo2 ?? '–' }}<span class="unit"> %</span></div></div>
                <div class="tile lvl-{{ tp(last()?.temperature) }}"><div class="lbl">Température</div><div class="val">{{ last()?.temperature ?? '–' }}<span class="unit"> °C</span></div></div>
                <div class="tile lvl-{{ sy(last()?.tensionSystolique) }}"><div class="lbl">Tension</div><div class="val">{{ last()?.tensionSystolique ?? '–' }}/{{ last()?.tensionDiastolique ?? '–' }}</div></div>
              </div>
              <h3 class="mt">Coordonnées</h3>
              <dl class="kv mt-s"><dt><app-icon name="phone" [size]="14" /> Téléphone</dt><dd>{{ d.telephone }}</dd><dt><app-icon name="pin" [size]="14" /> Adresse</dt><dd>{{ d.adresse }}</dd></dl>
              <h3 class="mt">Alertes récentes</h3>
              <div class="col mt-s">
                @for (a of d.alertes; track a.id) {
                  <div class="row"><span class="pill sev-{{ a.gravite }}">{{ a.gravite }}</span><b>{{ a.type }}</b><span class="muted small">{{ a.message }}</span><span class="spacer"></span><span class="muted tiny">{{ a.creeLe | date: 'dd/MM HH:mm' }}</span>@if (a.traitee) { <span class="pill ok">traitée</span> }</div>
                } @empty { <p class="muted small">Aucune alerte.</p> }
              </div>
            }
            @case ('constantes') {
              <h3>Fréquence cardiaque</h3><app-line-chart [values]="serie('frequenceCardiaque')" [labels]="labels()" color="#ef4444" unit="bpm" [refLine]="120" />
              <h3 class="mt">Saturation en oxygène</h3><app-line-chart [values]="serie('spo2')" [labels]="labels()" color="#2563eb" unit="%" [refLine]="90" />
              <h3 class="mt">Température</h3><app-line-chart [values]="serie('temperature')" [labels]="labels()" color="#f59e0b" unit="°C" [height]="120" />
              <p class="muted tiny mt-s">Survolez une courbe pour lire la valeur exacte. Les pointillés rouges indiquent les seuils d'alerte.</p>
            }
            @case ('soins') {
              <div class="row">@for (c of d.resumeSoins?.parType; track c.libelle) { <span class="pill">{{ c.libelle }} × {{ c.nombre }}</span> }
                <span class="spacer"></span><span class="muted small">{{ d.resumeSoins?.total }} soins au total</span></div>
              <ul class="timeline mt">
                @for (s of d.soins; track s.id) {
                  <li class="SUCCESS"><div class="row"><b>{{ s.type }}</b><span class="muted small">{{ s.date | date: 'dd MMM yyyy' }}</span></div><div>{{ s.description }}</div><div class="muted small">{{ s.praticien }}</div></li>
                } @empty { <li>Aucun soin enregistré.</li> }
              </ul>
            }
            @case ('traitements') {
              <div class="col">
                @for (t of d.traitements; track t.medicament) {
                  <div class="card flat row"><span class="kpi"><span class="ico" style="background:linear-gradient(135deg,#8b5cf6,#e535ab);width:38px;height:38px"><app-icon name="pill" /></span></span><div><b>{{ t.medicament }}</b><div class="muted small">{{ t.posologie }}</div></div></div>
                } @empty { <p class="muted">Aucun traitement en cours.</p> }
              </div>
            }
          }
          <details class="mt"><summary class="small bold" style="cursor:pointer;color:var(--primary)">Voir la requête GraphQL de cette fiche ({{ bytes() }} octets reçus)</summary><pre class="code mt-s">{{ detailQuery }}</pre></details>
        </div>
      }
    </app-overlay>`,
})
export class Dashboard {
  private api = inject(DashboardService);
  private wf = inject(WorkflowService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  risks: NiveauRisque[] = ['FAIBLE', 'MODERE', 'ELEVE', 'CRITIQUE'];
  presets = PRESETS;
  detailQuery = DETAIL_QUERY;
  drawerTabs: { key: DrawerTab; label: string }[] = [
    { key: 'apercu', label: 'Aperçu' }, { key: 'constantes', label: 'Constantes' }, { key: 'soins', label: 'Soins' }, { key: 'traitements', label: 'Traitements' },
  ];

  tab = signal<'patients' | 'explorer'>('patients');
  view = signal<'cards' | 'table'>('cards');
  search = signal(''); service = signal(''); pathologie = signal(''); risque = signal<NiveauRisque | ''>('');
  services = signal<string[]>([]);
  patients = signal<DashPatient[]>([]);
  fiches = signal<Fiche[]>([]);
  loading = signal(true);
  error = signal('');
  selected = signal<DashPatient | null>(null);
  drawerTab = signal<DrawerTab>('apercu');
  bytes = signal(0);

  // explorateur
  query = signal(PRESETS[0].query); vars = signal(PRESETS[0].vars);
  result = signal(''); runError = signal(''); running = signal(false); runMs = signal(-1); runBytes = signal(0);

  visible = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.patients().filter((p) => !q || (p.nomComplet + ' ' + (p.pathologie ?? '') + ' ' + p.service).toLowerCase().includes(q));
  });
  last = computed(() => this.selected()?.constantes?.[0]);
  private ordered = computed(() => [...(this.selected()?.constantes ?? [])].reverse());
  labels = computed(() => this.ordered().map((c) => timeLabel(c.mesureLe)));

  hr = (v?: number | null): Level => hrLevel(v);
  sp = (v?: number | null): Level => spo2Level(v);
  tp = (v?: number | null): Level => tempLevel(v);
  sy = (v?: number | null): Level => sysLevel(v);
  serie(k: 'frequenceCardiaque' | 'spo2' | 'temperature'): (number | null)[] { return this.ordered().map((c) => c[k] ?? null); }

  constructor() {
    this.api.services().subscribe({ next: (s) => this.services.set(s), error: () => undefined });
    this.load();
    this.loadFiches();
    interval(10000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => { this.load(true); this.loadFiches(); });
    // rafraichit quand un workflow se termine
    let seen = '';
    effect(() => {
      const done = this.wf.executions().find((e) => e.status !== 'RUNNING');
      const key = done ? done.id + done.status : '';
      if (key && key !== seen) { if (seen) { this.load(true); this.loadFiches(); } seen = key; }
    });
  }

  toggleRisk(r: NiveauRisque): void { this.risque.set(this.risque() === r ? '' : r); this.load(); }

  load(silent = false): void {
    if (!silent) this.loading.set(true);
    this.api.patients(this.service(), this.pathologie(), this.risque()).subscribe({
      next: (p) => { this.patients.set(p); this.error.set(''); this.loading.set(false); },
      error: (e) => { this.error.set('Service GraphQL indisponible : ' + e.message); this.loading.set(false); },
    });
  }
  loadFiches(): void { this.api.fiches(6).subscribe({ next: (f) => this.fiches.set(f), error: () => undefined }); }

  open(id: string): void {
    this.drawerTab.set('apercu');
    this.api.patient(id).subscribe({
      next: (p) => { this.selected.set(p); this.bytes.set(new Blob([JSON.stringify(p)]).size); },
      error: (e) => this.toast.error('Chargement impossible', e.message),
    });
  }

  preset(i: string): void {
    if (i === '') return;
    const p = PRESETS[+i];
    this.query.set(p.query); this.vars.set(p.vars); this.result.set(''); this.runError.set(''); this.runMs.set(-1);
  }

  run(): void {
    let variables: Record<string, unknown> = {};
    try { variables = this.vars().trim() ? JSON.parse(this.vars()) : {}; } catch { this.runError.set('Variables : JSON invalide'); return; }
    this.running.set(true); this.runError.set('');
    const t0 = performance.now();
    this.api.raw(this.query(), variables).subscribe({
      next: (r) => {
        const txt = JSON.stringify(r, null, 2);
        this.result.set(txt); this.runMs.set(Math.round(performance.now() - t0)); this.runBytes.set(new Blob([txt]).size); this.running.set(false);
      },
      error: (e) => { this.runError.set('Erreur : ' + (e.message ?? e.status)); this.running.set(false); },
    });
  }
}
