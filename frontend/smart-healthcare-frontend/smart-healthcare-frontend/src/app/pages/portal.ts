import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Creneau, Ordonnance, Patient, RendezVous } from '../core/models';
import { PortalService } from '../core/portal.service';
import { ToastService } from '../core/toast.service';
import { Avatar, Icon, Overlay } from '../ui/components';

type Tab = 'rdv' | 'book' | 'ord' | 'profil';
const PHONE = /^[+0-9 ]{8,15}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Service 2 (REST) : portail patient, rendez-vous (CRUD), ordonnances, profil. */
@Component({
  selector: 'app-portal',
  imports: [FormsModule, DatePipe, Icon, Avatar, Overlay],
  template: `
    <div class="page-head">
      <div><h1>Portail patient</h1><p class="sub">Rendez-vous, ordonnances et coordonnées · <span class="pill proto p-REST">REST</span></p></div>
    </div>

    <div class="card">
      <div class="row" style="gap:.6rem">
        @for (p of patients(); track p.id) {
          <button class="chip" [class.on]="patientId() === p.id" (click)="select(p.id)" style="padding:.3rem .8rem .3rem .3rem">
            <app-avatar [name]="p.prenom + ' ' + p.nom" [size]="28" /> {{ p.prenom }} {{ p.nom }}
          </button>
        } @empty { <span class="muted">Chargement des patients…</span> }
      </div>
    </div>
    @if (error()) { <div class="alert-box err mt"><app-icon name="alert" /> {{ error() }}</div> }

    <div class="seg mt">
      <button [class.on]="tab() === 'rdv'" (click)="tab.set('rdv')"><app-icon name="calendar" [size]="16" /> Mes rendez-vous <span class="pill">{{ upcoming().length }}</span></button>
      <button [class.on]="tab() === 'book'" (click)="tab.set('book')"><app-icon name="clock" [size]="16" /> {{ moving() ? 'Déplacer' : 'Réserver' }}</button>
      <button [class.on]="tab() === 'ord'" (click)="tab.set('ord')"><app-icon name="pill" [size]="16" /> Ordonnances</button>
      <button [class.on]="tab() === 'profil'" (click)="tab.set('profil')"><app-icon name="user" [size]="16" /> Profil</button>
    </div>

    <div class="mt">
    @switch (tab()) {
      @case ('rdv') {
        @if (rdvs().length === 0) {
          <div class="card empty"><div class="big">📅</div>Aucun rendez-vous.<br /><button class="btn mt" (click)="tab.set('book')">Prendre rendez-vous</button></div>
        } @else {
          <div class="grid g2">
            @for (r of rdvs(); track r.id) {
              <div class="card" [style.opacity]="r.statut === 'ANNULE' ? .6 : 1">
                <div class="row">
                  <div class="kpi"><span class="ico" [style.background]="r.urgent ? 'linear-gradient(135deg,#ef4444,#f97316)' : 'linear-gradient(135deg,#0e9aa7,#2563eb)'"><app-icon [name]="r.urgent ? 'zap' : 'calendar'" [size]="20" /></span></div>
                  <div><b>{{ r.creneau.dateHeure | date: 'EEEE d MMMM · HH:mm' }}</b><div class="muted small">{{ r.creneau.medecin }} — {{ r.creneau.specialite }}</div></div>
                  <span class="spacer"></span><span class="pill st-{{ r.statut }}">{{ r.statut }}</span>
                </div>
                @if (r.motif) { <p class="mt-s small">{{ r.motif }}</p> }
                @if (r.statut === 'PLANIFIE') {
                  <div class="row mt"><button class="btn soft sm" (click)="startMove(r)"><app-icon name="edit" [size]="14" /> Déplacer</button>
                    <button class="btn ghost sm" style="color:var(--danger);border-color:var(--danger)" (click)="askCancel(r)"><app-icon name="trash" [size]="14" /> Annuler</button></div>
                }
              </div>
            }
          </div>
        }
      }

      @case ('book') {
        <div class="card">
          @if (moving(); as m) {
            <div class="alert-box warnb" style="margin-bottom:1rem"><app-icon name="edit" /> <div>Déplacement du rendez-vous #{{ m.id }} ({{ m.creneau.dateHeure | date: 'dd/MM HH:mm' }}).
              <button class="btn soft sm" style="margin-left:.6rem" (click)="cancelMove()">Annuler le déplacement</button></div></div>
          }
          <div class="steps">
            <span class="s" [class.on]="step() === 1" [class.done]="step() > 1"><i>{{ step() > 1 ? '✓' : '1' }}</i> Spécialité</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 2" [class.done]="step() > 2"><i>{{ step() > 2 ? '✓' : '2' }}</i> Jour</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 3" [class.done]="step() > 3"><i>{{ step() > 3 ? '✓' : '3' }}</i> Heure</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 4"><i>4</i> Confirmation</span>
          </div>

          @switch (step()) {
            @case (1) {
              <div class="grid g4">
                @for (s of specialites; track s.key) {
                  <div class="spec" [class.on]="specialite() === s.key" (click)="pickSpec(s.key)"><div class="em">{{ s.emoji }}</div><b>{{ s.label }}</b></div>
                }
              </div>
            }
            @case (2) {
              @if (loadingSlots()) { <div class="skeleton"></div> }
              @else if (days().length === 0) { <div class="empty">Aucun créneau disponible pour cette spécialité.</div> }
              @else {
                <div class="daystrip">
                  @for (d of days(); track d.key) {
                    <div class="day" [class.on]="day() === d.key" (click)="pickDay(d.key)"><div class="tiny">{{ d.key | date: 'EEE' }}</div><div class="d">{{ d.key | date: 'd' }}</div><div class="tiny">{{ d.key | date: 'MMM' }} · {{ d.count }}</div></div>
                  }
                </div>
              }
              <button class="btn soft sm mt" (click)="step.set(1)">← Retour</button>
            }
            @case (3) {
              <div class="slots-grid row">
                @for (c of slotsOfDay(); track c.id) {
                  <button class="chip" style="padding:.55rem 1rem" [class.on]="slot()?.id === c.id" (click)="pickSlot(c)">{{ c.dateHeure | date: 'HH:mm' }} <span class="small" style="opacity:.75">{{ c.medecin }}</span></button>
                }
              </div>
              <button class="btn soft sm mt" (click)="step.set(2)">← Retour</button>
            }
            @case (4) {
              @if (slot(); as s) {
                <div class="card flat">
                  <div class="row"><div class="kpi"><span class="ico" style="background:linear-gradient(135deg,#0e9aa7,#2563eb)"><app-icon name="calendar" [size]="20" /></span></div>
                    <div><b>{{ s.dateHeure | date: 'EEEE d MMMM yyyy · HH:mm' }}</b><div class="muted small">{{ s.medecin }} — {{ s.specialite }} · {{ s.dureeMinutes }} min</div></div></div>
                </div>
                <label class="field mt">Motif de consultation<input [ngModel]="motif()" (ngModelChange)="motif.set($event)" placeholder="ex. contrôle, douleurs thoraciques…" style="min-width:100%" /></label>
                <div class="row mt"><button class="btn soft" (click)="step.set(3)">← Retour</button>
                  <button class="btn" [disabled]="busy()" (click)="confirm()">@if (busy()) { <span class="spinner"></span> } @else { <app-icon name="check" [size]="16" /> } {{ moving() ? 'Confirmer le déplacement' : 'Confirmer le rendez-vous' }}</button></div>
              }
            }
          }
        </div>
      }

      @case ('ord') {
        <div class="grid g2">
          @for (o of ordonnances(); track o.id) {
            <div class="card">
              <div class="row"><div class="kpi"><span class="ico" style="background:linear-gradient(135deg,#8b5cf6,#e535ab);width:40px;height:40px"><app-icon name="file" /></span></div>
                <div><b>Ordonnance #{{ o.id }}</b><div class="muted small">{{ o.dateEmission | date: 'd MMMM yyyy' }} · {{ o.medecin }}</div></div></div>
              <div class="col mt">
                @for (l of o.lignes; track l.medicament) { <div class="row"><app-icon name="pill" [size]="16" /><b>{{ l.medicament }}</b><span class="muted small">{{ l.posologie }}</span><span class="spacer"></span><span class="pill">{{ l.duree }}</span></div> }
              </div>
              @if (o.remarques) { <div class="alert-box warnb mt small">{{ o.remarques }}</div> }
            </div>
          } @empty { <div class="card empty" style="grid-column:1/-1"><div class="big">💊</div>Aucune ordonnance.</div> }
        </div>
      }

      @case ('profil') {
        @if (patient(); as p) {
          <div class="grid g2">
            <div class="card">
              <div class="card-head"><h2>Coordonnées</h2></div>
              <div class="col">
                <label class="field">Téléphone<input [ngModel]="phone()" (ngModelChange)="phone.set($event)" />@if (phoneErr()) { <span class="err">{{ phoneErr() }}</span> }</label>
                <label class="field">E-mail<input type="email" [ngModel]="email()" (ngModelChange)="email.set($event)" />@if (emailErr()) { <span class="err">{{ emailErr() }}</span> }</label>
                <label class="field">Adresse<input [ngModel]="adresse()" (ngModelChange)="adresse.set($event)" /></label>
                <div class="row"><button class="btn" [disabled]="!dirty() || !!phoneErr() || !!emailErr() || busy()" (click)="saveProfile()"><app-icon name="check" [size]="16" /> Enregistrer</button>
                  @if (dirty()) { <button class="btn soft" (click)="resetProfile()">Annuler</button> }</div>
              </div>
            </div>
            <div class="card">
              <div class="row"><app-avatar [name]="p.prenom + ' ' + p.nom" [size]="64" /><div><h2>{{ p.prenom }} {{ p.nom }}</h2><div class="muted">{{ p.id }}</div></div></div>
              <dl class="kv mt"><dt>Naissance</dt><dd>{{ p.dateNaissance | date: 'd MMMM yyyy' }}</dd><dt>Groupe sanguin</dt><dd><span class="pill r-CRITIQUE">{{ p.groupeSanguin }}</span></dd></dl>
            </div>
          </div>
        }
      }
    }
    </div>

    <app-overlay kind="modal" [open]="!!toCancel()" (closed)="toCancel.set(null)">
      @if (toCancel(); as r) {
        <h2>Annuler ce rendez-vous ?</h2>
        <p class="muted mt-s">{{ r.creneau.dateHeure | date: 'EEEE d MMMM · HH:mm' }} avec {{ r.creneau.medecin }}. Le créneau sera libéré.</p>
        <div class="row mt" style="justify-content:flex-end"><button class="btn soft" (click)="toCancel.set(null)">Conserver</button><button class="btn danger" (click)="doCancel(r)">Oui, annuler</button></div>
      }
    </app-overlay>`,
})
export class Portal {
  private api = inject(PortalService);
  private toast = inject(ToastService);

  specialites = [
    { key: 'Medecine generale', label: 'Médecine générale', emoji: '🩺' }, { key: 'Cardiologie', label: 'Cardiologie', emoji: '❤️' },
    { key: 'Pneumologie', label: 'Pneumologie', emoji: '🫁' }, { key: 'Endocrinologie', label: 'Endocrinologie', emoji: '🧬' },
    { key: 'Gynecologie', label: 'Gynécologie', emoji: '🤰' },
  ];

  tab = signal<Tab>('rdv');
  patients = signal<Patient[]>([]);
  patientId = signal('');
  rdvs = signal<RendezVous[]>([]);
  ordonnances = signal<Ordonnance[]>([]);
  error = signal('');
  busy = signal(false);

  // reservation
  step = signal(1);
  specialite = signal('');
  slots = signal<Creneau[]>([]);
  loadingSlots = signal(false);
  day = signal('');
  slot = signal<Creneau | null>(null);
  motif = signal('');
  moving = signal<RendezVous | null>(null);
  toCancel = signal<RendezVous | null>(null);

  // profil
  phone = signal(''); email = signal(''); adresse = signal('');

  patient = computed(() => this.patients().find((p) => p.id === this.patientId()) ?? null);
  upcoming = computed(() => this.rdvs().filter((r) => r.statut === 'PLANIFIE' || r.statut === 'URGENCE'));
  days = computed(() => {
    const m = new Map<string, number>();
    for (const c of this.slots()) { const k = c.dateHeure.slice(0, 10); m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m.entries()].sort().map(([key, count]) => ({ key, count }));
  });
  slotsOfDay = computed(() => this.slots().filter((c) => c.dateHeure.startsWith(this.day())));
  dirty = computed(() => { const p = this.patient(); return !!p && (this.phone() !== (p.telephone ?? '') || this.email() !== (p.email ?? '') || this.adresse() !== (p.adresse ?? '')); });
  phoneErr = computed(() => (this.phone() && !PHONE.test(this.phone()) ? 'Numéro invalide (8 à 15 chiffres, + et espaces autorisés)' : ''));
  emailErr = computed(() => (this.email() && !EMAIL.test(this.email()) ? 'Adresse e-mail invalide' : ''));

  constructor() {
    this.api.patients().subscribe({
      next: (p) => { this.patients.set(p); if (p.length) this.select(p[0].id); },
      error: () => this.error.set('Service REST indisponible (via la gateway).'),
    });
  }

  select(id: string): void {
    this.patientId.set(id);
    this.cancelMove();
    this.resetProfile();
    this.api.rendezVous(id).subscribe((r) => this.rdvs.set(r));
    this.api.ordonnances(id).subscribe((o) => this.ordonnances.set(o));
  }
  private refresh(): void { this.api.rendezVous(this.patientId()).subscribe((r) => this.rdvs.set(r)); }

  // ---- reservation
  pickSpec(key: string): void {
    this.specialite.set(key); this.day.set(''); this.slot.set(null); this.loadingSlots.set(true); this.step.set(2);
    this.api.creneaux(key).subscribe({ next: (s) => { this.slots.set(s); this.loadingSlots.set(false); }, error: () => { this.loadingSlots.set(false); this.toast.error('Créneaux indisponibles'); } });
  }
  pickDay(key: string): void { this.day.set(key); this.slot.set(null); this.step.set(3); }
  pickSlot(c: Creneau): void { this.slot.set(c); this.step.set(4); }
  startMove(r: RendezVous): void { this.moving.set(r); this.motif.set(r.motif ?? ''); this.step.set(1); this.tab.set('book'); this.toast.info('Choisissez un nouveau créneau'); }
  cancelMove(): void { this.moving.set(null); this.step.set(1); this.specialite.set(''); this.slot.set(null); this.motif.set(''); }

  confirm(): void {
    const s = this.slot(); if (!s) return;
    this.busy.set(true);
    const m = this.moving();
    const obs = m ? this.api.modify(m.id, { creneauId: s.id, motif: this.motif() || undefined }) : this.api.book(this.patientId(), s.id, this.motif() || 'Consultation');
    obs.subscribe({
      next: () => { this.busy.set(false); this.toast.success(m ? 'Rendez-vous déplacé' : 'Rendez-vous confirmé', s.medecin); this.cancelMove(); this.refresh(); this.tab.set('rdv'); },
      error: (e) => { this.busy.set(false); this.fail(e); this.pickSpec(this.specialite()); },
    });
  }

  askCancel(r: RendezVous): void { this.toCancel.set(r); }
  doCancel(r: RendezVous): void {
    this.api.cancel(r.id).subscribe({ next: () => { this.toCancel.set(null); this.toast.success('Rendez-vous annulé', 'Le créneau a été libéré'); this.refresh(); }, error: (e) => this.fail(e) });
  }

  // ---- profil
  resetProfile(): void { const p = this.patient(); this.phone.set(p?.telephone ?? ''); this.email.set(p?.email ?? ''); this.adresse.set(p?.adresse ?? ''); }
  saveProfile(): void {
    const p = this.patient(); if (!p) return;
    this.busy.set(true);
    this.api.updatePatient(p.id, { telephone: this.phone(), email: this.email(), adresse: this.adresse() }).subscribe({
      next: (u) => { this.busy.set(false); this.patients.update((l) => l.map((x) => (x.id === u.id ? u : x))); this.resetProfile(); this.toast.success('Coordonnées mises à jour'); },
      error: (e) => { this.busy.set(false); this.fail(e); },
    });
  }

  private fail(e: HttpErrorResponse): void { this.toast.error('Opération refusée', e.error?.detail ?? e.message); }
}
