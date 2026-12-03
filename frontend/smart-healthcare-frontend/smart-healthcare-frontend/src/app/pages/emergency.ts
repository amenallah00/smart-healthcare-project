import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { interval } from 'rxjs';
import { Patient, Vitals, WorkflowExecution, WorkflowStep } from '../core/models';
import { PortalService } from '../core/portal.service';
import { ToastService } from '../core/toast.service';
import { Level, hrLevel, spo2Level, sysLevel, tempLevel, timeLabel } from '../core/util';
import { WorkflowService } from '../core/workflow.service';
import { AuthService } from '../core/auth.service';
import { Avatar, Icon, LineChart, Overlay } from '../ui/components';

type StageState = 'pending' | 'running' | 'success' | 'failed' | 'skipped';
interface Stage { proto: WorkflowStep['protocol']; steps: WorkflowStep[]; state: StageState; ms: number; }
const PROTOS: WorkflowStep['protocol'][] = ['gRPC', 'SOAP', 'REST', 'GraphQL'];
const STATE_LABEL: Record<StageState, string> = { pending: 'En attente', running: 'En cours…', success: 'Terminé', failed: 'Échec', skipped: 'Ignoré' };

interface Scenario { emoji: string; label: string; desc: string; type: string; severity: 'HIGH' | 'CRITICAL'; value: number; unit: string; msg: string; }

/** Partie A : alertes gRPC en direct + workflow d'orchestration gRPC -> SOAP -> REST -> GraphQL. */
@Component({
  selector: 'app-emergency',
  imports: [FormsModule, DatePipe, Icon, Avatar, LineChart, Overlay],
  template: `
    <div class="page-head">
      <div><h1>Urgences temps réel</h1><p class="sub">Une alerte capteur déclenche automatiquement la prise en charge · <span class="pill proto p-gRPC">gRPC</span></p></div>
      <span class="spacer"></span>
      <span class="pill st-{{ wf.connected() ? 'UP' : 'DOWN' }}"><i class="spinner" style="width:8px;height:8px;border-width:2px"></i> flux {{ wf.connected() ? 'connecté' : 'hors ligne' }}</span>
    </div>

    <!-- ===================== Moniteur ===================== -->
    <div class="card">
      <div class="card-head">
        <h2>Moniteur du capteur</h2><span class="muted small">(gRPC · GetLastVitals toutes les 2 s)</span><span class="spacer"></span>
        <select class="input" style="min-width:220px" [ngModel]="patientId()" (ngModelChange)="patientId.set($event)">
          @for (p of patients(); track p.id) {
            <option [value]="p.id">{{ p.prenom }} {{ p.nom }} ({{ p.id }})</option>
          }
        </select>
      </div>
      @if (last(); as v) {
        <div class="row" style="margin-bottom:.8rem"><span class="pill" [class.ok]="active()" [class.warn]="!active()"><i class="spinner" style="width:8px;height:8px;border-width:2px"></i> {{ active() ? 'Capteur actif' : 'Pas de nouvelle mesure' }}</span></div>
        <div class="grid g4" style="gap:.7rem">
          <div class="tile lvl-{{ hr(v.heartRate) }}"><div class="lbl">Fréquence cardiaque</div><div class="val"><span class="heartbeat" [style.--bpm]="beatSec() + 's'"><app-icon name="heart" [size]="22" /></span> {{ v.heartRate }}<span class="unit"> bpm</span></div></div>
          <div class="tile lvl-{{ sp(v.spo2) }}"><div class="lbl">SpO₂</div><div class="val">{{ v.spo2 }}<span class="unit"> %</span></div></div>
          <div class="tile lvl-{{ tp(v.temperature) }}"><div class="lbl">Température</div><div class="val">{{ v.temperature }}<span class="unit"> °C</span></div></div>
          <div class="tile lvl-{{ v.fallDetected ? 'bad' : sy(v.systolic) }}"><div class="lbl">{{ v.fallDetected ? 'Chute détectée' : 'Tension' }}</div><div class="val">{{ v.fallDetected ? '⚠' : v.systolic + '/' + v.diastolic }}</div></div>
        </div>
        <div class="grid g2 mt"><div><h3>FC (bpm)</h3><app-line-chart [values]="hrSeries()" [labels]="labels()" color="#ef4444" unit="bpm" [height]="130" [refLine]="120" /></div>
          <div><h3>SpO₂ (%)</h3><app-line-chart [values]="spSeries()" [labels]="labels()" color="#f59e0b" unit="%" [height]="130" [refLine]="90" /></div></div>
      } @else {
        <div class="empty"><div class="big">📡</div>Aucune mesure reçue pour <b>{{ patientId() }}</b>.<div class="small mt-s">Lancez le capteur virtuel :<br /><code>python sensor_simulator.py --host localhost:9091 --patient {{ patientId() }} --scenario cardiac --anomaly-after 10</code></div></div>
      }
    </div>

    <!-- ===================== Scénarios + flux ===================== -->
    <div class="grid g-side mt">
      <div class="card">
        <div class="card-head"><h2>Déclencher une alerte</h2><span class="muted small">pour {{ patientId() }}</span></div>
        <div class="grid g2" style="gap:.7rem">
          @for (s of scenarios; track s.type) {
            <button class="card flat hover-lift" style="text-align:left" [disabled]="running()" (click)="trigger(s)">
              <div class="row"><span style="font-size:1.7rem">{{ s.emoji }}</span><div><b>{{ s.label }}</b><div class="muted small">{{ s.desc }}</div></div></div>
              <div class="row mt-s"><span class="pill sev-{{ s.severity }}">{{ s.severity }}</span>@if (running() && runningType() === s.type) { <span class="spinner"></span> }</div>
            </button>
          }
        </div>
        @if (error()) { <div class="alert-box err mt"><app-icon name="alert" /> {{ error() }}</div> }
      </div>

      <div class="card">
        <div class="card-head"><h2>Alertes en direct</h2><span class="spacer"></span>@if (wf.alerts().length) { <span class="pill">{{ wf.alerts().length }}</span> }</div>
        <div class="feed">
          @for (a of wf.alerts(); track a.alertId) {
            <div class="feed-item {{ a.severity }}"><div class="row"><span class="pill sev-{{ a.severity }}">{{ a.severity }}</span><b>{{ a.type }}</b><span class="spacer"></span><span class="muted tiny">{{ a.timestampMs | date: 'HH:mm:ss' }}</span></div><div class="small">{{ a.patientId }} — {{ a.message }}</div></div>
          } @empty { <div class="empty"><div class="big">🔔</div>En attente d'alertes…</div> }
        </div>
      </div>
    </div>

    <!-- ===================== Pipeline ===================== -->
    <div class="card mt">
      <div class="card-head"><h2>Exécution du workflow</h2>
        @if (current(); as e) {
          <span class="pill st-{{ e.status }}">{{ e.status }}</span>
          <span class="pill" [class.warn]="!e.acknowledgementStatus || e.acknowledgementStatus === 'PENDING'" [class.ok]="e.acknowledgementStatus === 'CLOSED'">
            {{ e.acknowledgementStatus === 'CLOSED' ? 'Clôturée ✓' : e.acknowledgementStatus === 'IN_PROGRESS' ? 'Prise en charge' : 'En attente médecin' }}
          </span>
          <span class="muted small">#{{ e.id }} · {{ e.alert.type }} · {{ e.alert.patientId }}@if (elapsed(e) !== null) { · {{ elapsed(e) }} ms }</span>
        }
        <span class="spacer"></span>
        @if (current(); as e) {
          @if (e.acknowledgementStatus !== 'CLOSED') {
            <button class="btn soft sm" (click)="openAck(e, 'IN_PROGRESS')">🩺 Prendre en charge</button>
            <button class="btn sm" (click)="openAck(e, 'CLOSED')">✅ Clôturer l'alerte</button>
          }
        }
        @if (wf.executions().length > 1) {
          <select class="input" style="min-width:0" [ngModel]="selectedId()" (ngModelChange)="selectedId.set($event)">
            @for (e of wf.executions(); track e.id) { <option [value]="e.id">{{ e.startedAt | date: 'HH:mm:ss' }} — {{ e.alert.type }} ({{ e.alert.patientId }})</option> }
          </select>
        }
      </div>
      @if (current()) {
        <div class="pipeline">
          @for (s of stages(); track s.proto; let i = $index) {
            <div class="stage {{ s.state }}" [class.sel]="stageFilter() === s.proto" (click)="stageFilter.set(stageFilter() === s.proto ? '' : s.proto)">
              <div class="top"><span class="pill proto p-{{ s.proto }}">{{ s.proto }}</span>@if (s.state === 'running') { <span class="spinner" style="color:var(--warn)"></span> }</div>
              <div class="st">{{ label(s.state) }}</div>
              <div class="small muted">{{ s.steps.length }} étape(s) · {{ s.ms }} ms</div>
            </div>
            @if (i < 3) { <span class="link" [class.on]="s.state === 'success' || s.state === 'skipped'" [class.run]="stages()[i + 1].state === 'running'"></span> }
          }
        </div>
        <ul class="timeline mt">
          @for (s of visibleSteps(); track $index) {
            <li class="{{ s.status }}">
              <div class="row"><span class="pill proto p-{{ s.protocol }}">{{ s.protocol }}</span><b>{{ s.name }}</b><span class="spacer"></span><span class="pill st-{{ s.status }}">{{ s.status }}</span><span class="muted tiny">{{ s.durationMs }} ms</span></div>
              <div class="small muted">{{ s.detail }}</div>
            </li>
          }
        </ul>
        @if (current()?.medicalNotes || current()?.acknowledgedBy) {
          <div class="alert-box okb mt">
            <app-icon name="check" />
            <div>
              <b>Compte-rendu médical ({{ current()?.acknowledgedBy }})</b>
              @if (current()?.acknowledgedAt) { <span class="muted tiny"> · {{ current()?.acknowledgedAt | date: 'dd/MM HH:mm' }}</span> }
              <div>{{ current()?.medicalNotes || 'Alerte prise en charge.' }}</div>
            </div>
          </div>
        }
      } @else { <div class="empty"><div class="big">⚙️</div>Aucune exécution. Déclenchez un scénario ci-dessus.</div> }
    </div>

    <!-- ===================== Fiche d'intervention ===================== -->
    @if (current()?.fiche; as f) {
      <div class="card mt" style="border-left:6px solid var(--danger)">
        <div class="card-head"><h2>Fiche d'intervention d'urgence #{{ f.id }}</h2><span class="pill proto p-GraphQL">GraphQL</span><span class="spacer"></span>
          <button class="btn soft sm no-print" (click)="print()"><app-icon name="print" [size]="14" /> Imprimer</button></div>
        <div class="grid g3">
          <div>
            <div class="row"><app-avatar [name]="f.patient.nomComplet" [size]="52" /><div><b style="font-size:1.1rem">{{ f.patient.nomComplet }}</b><div class="muted small">{{ f.patient.age }} ans · {{ f.patient.service }}</div></div></div>
            <div class="row mt-s"><span class="pill r-{{ f.patient.niveauRisque }}">Risque {{ f.patient.niveauRisque }}</span><span class="pill">{{ f.patient.pathologie }}</span></div>
            <dl class="kv mt" style="grid-template-columns:90px 1fr"><dt>Adresse</dt><dd>{{ f.patient.adresse }}</dd><dt>Téléphone</dt><dd>{{ f.patient.telephone }}</dd></dl>
            <h3 class="mt">Traitement en cours</h3>
            <div class="col mt-s">@for (t of f.patient.traitements; track t.medicament) { <div class="row small"><app-icon name="pill" [size]="14" /> {{ t.medicament }}</div> }</div>
          </div>
          <div>
            <h3>Prise en charge</h3>
            <dl class="kv mt-s" style="grid-template-columns:120px 1fr">
              <dt>Alerte</dt><dd>{{ f.alerteType }} <span class="pill sev-{{ f.gravite }}">{{ f.gravite }}</span></dd>
              <dt>Valeur</dt><dd>{{ f.valeurMesuree }} {{ f.unite }}</dd>
              <dt>CNAM</dt><dd>{{ f.priseEnChargeCnam == null ? 'indéterminé' : (f.priseEnChargeCnam ? 'droits ouverts · ' + f.tauxRemboursement + ' %' : 'droits fermés') }}</dd>
              <dt>Feuille de soins</dt><dd>{{ f.feuilleSoinsNumero ?? '–' }}</dd>
              <dt>Consultation</dt><dd>{{ f.medecinAssigne ?? '–' }}<div class="muted small">{{ f.creneauDateHeure | date: 'dd/MM HH:mm' }}</div></dd>
              <dt>Ambulance</dt><dd>{{ f.ambulanceDispatchee ? '🚑 ' + f.ambulanceImmatriculation + ' · ETA ' + f.ambulanceEta + ' min' : 'non requise' }}</dd>
            </dl>
            <div class="alert-box warnb mt small"><app-icon name="alert" /><div><b>Consignes :</b> {{ f.recommandations }}</div></div>
          </div>
          <div>
            <h3>Fréquence cardiaque récente</h3>
            <app-line-chart [values]="ficheHr()" [labels]="ficheLabels()" color="#ef4444" unit="bpm" [height]="140" />
            <h3 class="mt">Alertes du patient</h3>
            @for (a of f.patient.alertes; track a.id) { <div class="row small mt-s"><span class="pill sev-{{ a.gravite }}">{{ a.gravite }}</span>{{ a.type }}<span class="spacer"></span><span class="muted tiny">{{ a.creeLe | date: 'dd/MM HH:mm' }}</span></div> }
          </div>
        </div>
      </div>
    }

    <!-- ===================== Notifications multi-canaux ===================== -->
    <div class="card mt">
      <div class="card-head">
        <h2>Notifications d'urgence émises</h2>
        <span class="muted small">(SMS · Email · Webhook automatique)</span>
        <span class="spacer"></span>
        <button class="btn soft sm" (click)="loadNotifications()"><app-icon name="activity" [size]="14" /> Actualiser</button>
      </div>
      <div class="grid g3 mt-s">
        @for (n of notifications(); track n.id) {
          <div class="card flat" style="border-left: 4px solid var(--accent); padding: 0.8rem">
            <div class="row" style="margin-bottom: 0.4rem">
              <span class="pill" [class.proto]="true" [class.p-gRPC]="n.channel === 'SMS'" [class.p-REST]="n.channel === 'EMAIL'" [class.p-GraphQL]="n.channel === 'WEBHOOK'">{{ n.channel }}</span>
              <span class="pill sev-{{ n.severity }}">{{ n.severity }}</span>
              <span class="spacer"></span>
              <span class="muted tiny">{{ n.timestamp | date: 'HH:mm:ss' }}</span>
            </div>
            <div class="small"><b>Destinataire :</b> {{ n.recipient }}</div>
            <div class="small" style="margin-top: 0.3rem"><b>Objet :</b> {{ n.subject }}</div>
            <div class="small muted" style="margin-top: 0.3rem; font-size: 0.78rem; background: var(--bg-soft, #f8fafc); padding: 0.4rem; border-radius: 4px">{{ n.content }}</div>
          </div>
        } @empty {
          <div class="empty col-span-3" style="padding: 1.5rem">
            <div class="big">📲</div>
            Aucune notification émise pour le moment. Déclenchez un scénario ci-dessus.
          </div>
        }
      </div>
    </div>

    <!-- ===================== Modal Acquittement / Compte-rendu ===================== -->
    <app-overlay kind="modal" [open]="!!ackTarget()" (closed)="ackTarget.set(null)">
      @if (ackTarget(); as target) {
        <h2>{{ ackStatus() === 'CLOSED' ? "Clôturer l'alerte" : "Prendre en charge l'alerte" }}</h2>
        <p class="muted small mt-s">{{ target.alert.type }} · Patient {{ target.alert.patientId }}</p>
        <label class="field mt">Compte-rendu / Notes d'intervention médicale
          <textarea rows="4" [(ngModel)]="ackNotes" name="ackNotes" placeholder="Observation clinique, traitement administré, orientation…"></textarea>
        </label>
        <div class="row mt" style="justify-content:flex-end">
          <button class="btn soft" (click)="ackTarget.set(null)">Annuler</button>
          <button class="btn" [disabled]="ackSaving()" (click)="submitAck()">
            @if (ackSaving()) { <span class="spinner"></span> } Confirmer
          </button>
        </div>
      }
    </app-overlay>
  `,
})
export class Emergency {
  wf = inject(WorkflowService);
  private portal = inject(PortalService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  ackTarget = signal<WorkflowExecution | null>(null);
  ackStatus = signal<'IN_PROGRESS' | 'CLOSED'>('IN_PROGRESS');
  ackNotes = '';
  ackSaving = signal(false);

  /** Pre-selection via /urgences?patient=PAT-001 */
  patient = input<string | undefined>();

  scenarios: Scenario[] = [
    { emoji: '❤️‍🔥', label: 'Crise cardiaque', desc: 'FC 172 bpm', type: 'CRISE_CARDIAQUE', severity: 'CRITICAL', value: 172, unit: 'bpm', msg: 'Frequence cardiaque critique : 172 bpm' },
    { emoji: '🫁', label: 'Détresse respiratoire', desc: 'SpO₂ 81 %', type: 'DETRESSE_RESPIRATOIRE', severity: 'CRITICAL', value: 81, unit: '%', msg: 'Saturation en oxygene critique : 81 %' },
    { emoji: '🤕', label: 'Chute détectée', desc: 'Capteur de mouvement', type: 'CHUTE', severity: 'HIGH', value: 1, unit: '', msg: 'Chute detectee par le capteur' },
    { emoji: '🩸', label: 'Crise hypertensive', desc: 'Tension 192 mmHg', type: 'CRISE_HYPERTENSIVE', severity: 'HIGH', value: 192, unit: 'mmHg', msg: 'Tension systolique elevee : 192 mmHg' },
  ];

  patients = signal<Patient[]>([]);
  patientId = signal('PAT-001');
  running = signal(false);
  runningType = signal('');
  error = signal('');
  selectedId = signal('');
  stageFilter = signal<string>('');
  notifications = signal<any[]>([]);

  // moniteur
  history = signal<{ t: string; v: Vitals }[]>([]);
  active = signal(false);
  private lastChange = 0;
  private lastKey = '';

  last = computed(() => this.history().at(-1)?.v ?? null);
  labels = computed(() => this.history().map((h) => h.t));
  hrSeries = computed(() => this.history().map((h) => h.v.heartRate || null));
  spSeries = computed(() => this.history().map((h) => h.v.spo2 || null));
  beatSec = computed(() => { const hr = this.last()?.heartRate ?? 70; return Math.max(0.3, Math.min(2, 60 / (hr || 70))).toFixed(2); });

  current = computed<WorkflowExecution | undefined>(() => {
    const list = this.wf.executions();
    return list.find((e) => e.id === this.selectedId()) ?? list[0];
  });
  stages = computed<Stage[]>(() => {
    const e = this.current();
    return PROTOS.map((proto) => {
      const steps = e?.steps.filter((s) => s.protocol === proto) ?? [];
      let state: StageState = 'pending';
      if (steps.length) {
        if (steps.some((s) => s.status === 'RUNNING')) state = 'running';
        else if (steps.some((s) => s.status === 'FAILED')) state = 'failed';
        else if (steps.every((s) => s.status === 'SKIPPED')) state = 'skipped';
        else state = 'success';
      }
      return { proto, steps, state, ms: steps.reduce((a, s) => a + s.durationMs, 0) };
    });
  });
  visibleSteps = computed(() => (this.current()?.steps ?? []).filter((s) => !this.stageFilter() || s.protocol === this.stageFilter()));
  private ficheConstantes = computed(() => [...(this.current()?.fiche?.patient.constantes ?? [])].reverse());
  ficheHr = computed(() => this.ficheConstantes().map((c) => c.frequenceCardiaque ?? null));
  ficheLabels = computed(() => this.ficheConstantes().map((c) => timeLabel(c.mesureLe)));

  hr = (v?: number | null): Level => hrLevel(v);
  sp = (v?: number | null): Level => spo2Level(v);
  tp = (v?: number | null): Level => tempLevel(v);
  sy = (v?: number | null): Level => sysLevel(v);
  label(s: StageState): string { return STATE_LABEL[s]; }
  elapsed(e: WorkflowExecution): number | null { return e.finishedAt ? new Date(e.finishedAt).getTime() - new Date(e.startedAt).getTime() : null; }

  constructor() {
    this.wf.unread.set(0);
    this.portal.patients().subscribe({ next: (p) => this.patients.set(p), error: () => undefined });
    effect(() => { const p = this.patient(); if (p) this.patientId.set(p); });
    // changement de patient : on repart d'un historique vide
    effect(() => { this.patientId(); this.history.set([]); this.lastKey = ''; this.active.set(false); this.poll(); });
    interval(2000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.poll());
    // la pastille "non lues" reste a zero tant que la page est ouverte
    effect(() => { this.wf.alerts(); this.wf.unread.set(0); });
    this.loadNotifications();
  }

  loadNotifications(): void {
    this.wf.getNotifications().subscribe({
      next: (list) => this.notifications.set(list),
      error: () => undefined
    });
  }

  private poll(): void {
    const id = this.patientId();
    this.wf.latestVitals(id).subscribe({
      next: (v) => {
        if (id !== this.patientId()) return;
        const key = JSON.stringify(v);
        if (key !== this.lastKey) { this.lastKey = key; this.lastChange = Date.now(); this.history.update((h) => [...h, { t: timeLabel(new Date().toISOString()) + ':' + String(new Date().getSeconds()).padStart(2, '0'), v }].slice(-40)); }
        this.active.set(Date.now() - this.lastChange < 6000);
      },
      error: () => this.active.set(false),
    });
  }

  trigger(s: Scenario): void {
    this.running.set(true); this.runningType.set(s.type); this.error.set(''); this.stageFilter.set('');
    this.wf.trigger({ patientId: this.patientId(), type: s.type, severity: s.severity, message: s.msg, measuredValue: s.value, unit: s.unit }).subscribe({
      next: (e) => {
        this.running.set(false); this.selectedId.set(e.id);
        this.wf.executions.update((l) => [e, ...l.filter((x) => x.id !== e.id)]);
        this.loadNotifications();
        if (e.status === 'COMPLETED') this.toast.success('Prise en charge terminée', 'Fiche d\'intervention publiée');
        else this.toast.warn('Prise en charge ' + e.status, 'Une étape a échoué — voir le détail');
      },
      error: (e) => { this.running.set(false); this.error.set('Orchestrateur indisponible : ' + (e.message ?? e.status)); },
    });
  }

  openAck(e: WorkflowExecution, status: 'IN_PROGRESS' | 'CLOSED'): void {
    this.ackTarget.set(e);
    this.ackStatus.set(status);
    this.ackNotes = e.medicalNotes ?? '';
  }

  submitAck(): void {
    const target = this.ackTarget(); if (!target) return;
    this.ackSaving.set(true);
    const doctorName = this.auth.currentUser()?.fullName || 'Dr. Sonia Ben Ali';
    this.wf.acknowledge(target.id, { status: this.ackStatus(), doctorName, medicalNotes: this.ackNotes }).subscribe({
      next: () => {
        this.ackSaving.set(false);
        this.ackTarget.set(null);
        this.toast.success(
          this.ackStatus() === 'CLOSED' ? 'Alerte clôturée' : 'Alerte prise en charge',
          `Compte-rendu enregistré par ${doctorName}`
        );
      },
      error: (e) => { this.ackSaving.set(false); this.toast.error('Erreur', e.message); },
    });
  }

  print(): void { window.print(); }
}
