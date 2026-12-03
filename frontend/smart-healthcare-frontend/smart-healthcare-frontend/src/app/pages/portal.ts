import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Creneau,
  Ordonnance,
  Patient,
  PersonalVital,
  RendezVous,
  WorkflowExecution,
} from '../core/models';
import { PortalService } from '../core/portal.service';
import { ToastService } from '../core/toast.service';
import { AuthService } from '../core/auth.service';
import { WorkflowService } from '../core/workflow.service';
import { downloadOrdonnancePdf } from '../core/pdf.util';
import { Avatar, Icon, LineChart, Overlay } from '../ui/components';
import { TeleconsultModal } from '../ui/teleconsult-modal';

type Tab = 'rdv' | 'book' | 'carnet' | 'ord' | 'profil';
const PHONE = /^[+0-9 ]{8,15}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface CalendarCell {
  key: string;
  dayNum: number;
  inMonth: boolean;
  isToday: boolean;
  slotsCount: number;
}

/** Service 2 (REST) : portail patient, RDV & calendrier complet, téléconsultation, carnet & rappels, PDF QR, SOS urgence. */
@Component({
  selector: 'app-portal',
  imports: [FormsModule, DatePipe, Icon, Avatar, LineChart, Overlay, TeleconsultModal],
  template: `
    <div class="page-head">
      <div>
        <h1>Portail patient</h1>
        <p class="sub">Rendez-vous, téléconsultation, carnet de santé, ordonnances & SOS · <span class="pill proto p-REST">REST</span></p>
      </div>
      <span class="spacer"></span>
      <button class="btn danger sos-btn" (click)="openSosConfirm()" title="Déclencher une alerte d'urgence gRPC">
        🚨 SOS Urgence
      </button>
      @if (!auth.isPatient()) {
        <button class="btn dark" (click)="patientModalOpen.set(true)">
          <app-icon name="user" [size]="16" /> Liste des patients ({{ patients().length }})
        </button>
      }
    </div>

    <!-- Bannière patient actif -->
    @if (patient(); as p) {
      <div class="card patient-banner">
        <div class="row">
          <app-avatar [name]="p.prenom + ' ' + p.nom" [size]="46" />
          <div>
            <div class="row" style="gap:.5rem">
              <h3 style="margin:0; font-size:1.12rem">{{ p.prenom }} {{ p.nom }}</h3>
              <span class="pill" style="background:#0c0c0f;color:#fbbf24">{{ p.id }}</span>
              <span class="pill r-CRITIQUE">{{ p.groupeSanguin || 'N/A' }}</span>
            </div>
            <div class="muted small mt-s">
              {{ auth.isPatient() ? 'Votre espace personnel' : 'Dossier sélectionné' }} · {{ p.telephone || 'Tél. non renseigné' }} · {{ p.email || 'E-mail non renseigné' }}
            </div>
          </div>
          <span class="spacer"></span>
          @if (!auth.isPatient()) {
            <button class="btn soft sm" (click)="patientModalOpen.set(true)">Changer de patient</button>
          }
        </div>
      </div>
    } @else if (!error()) {
      <div class="card empty">Chargement du dossier patient…</div>
    }

    @if (error()) { <div class="alert-box err mt"><app-icon name="alert" /> {{ error() }}</div> }

    <div class="seg mt">
      <button [class.on]="tab() === 'rdv'" (click)="tab.set('rdv')"><app-icon name="calendar" [size]="16" /> Mes rendez-vous <span class="pill" style="background:#f59e0b;color:#0c0c0f">{{ upcoming().length }}</span></button>
      <button [class.on]="tab() === 'book'" (click)="tab.set('book')"><app-icon name="clock" [size]="16" /> {{ moving() ? 'Déplacer un RDV' : 'Réserver (Calendrier)' }}</button>
      <button [class.on]="tab() === 'carnet'" (click)="tab.set('carnet')"><app-icon name="activity" [size]="16" /> Carnet & Rappels</button>
      <button [class.on]="tab() === 'ord'" (click)="tab.set('ord')"><app-icon name="pill" [size]="16" /> Ordonnances</button>
      <button [class.on]="tab() === 'profil'" (click)="tab.set('profil')"><app-icon name="user" [size]="16" /> Profil</button>
    </div>

    <div class="mt">
    @switch (tab()) {
      @case ('rdv') {
        @if (rdvs().length === 0) {
          <div class="card empty"><div class="big">📅</div>Aucun rendez-vous planifié.<br /><button class="btn mt" (click)="tab.set('book')">Prendre rendez-vous</button></div>
        } @else {
          <div class="grid g2">
            @for (r of rdvs(); track r.id) {
              <div class="card" [style.opacity]="r.statut === 'ANNULE' ? .55 : 1">
                <div class="row">
                  <div class="kpi"><span class="ico" [style.background]="r.urgent ? 'linear-gradient(135deg,#e11d48,#ea580c)' : 'linear-gradient(135deg,#f59e0b,#ea580c)'"><app-icon [name]="r.urgent ? 'zap' : 'calendar'" [size]="20" /></span></div>
                  <div><b>{{ r.creneau.dateHeure | date: 'EEEE d MMMM · HH:mm' }}</b><div class="muted small">{{ r.creneau.medecin }} — {{ r.creneau.specialite }}</div></div>
                  <span class="spacer"></span><span class="pill st-{{ r.statut }}">{{ r.statut }}</span>
                </div>
                @if (r.motif) { <p class="mt-s small muted">Motif : {{ r.motif }}</p> }
                @if (r.statut === 'PLANIFIE' || r.statut === 'URGENCE') {
                  <div class="row mt">
                    <button class="btn sm" (click)="openTeleconsult(r)">💬 Chat & Visio</button>
                    @if (r.statut === 'PLANIFIE') {
                      <button class="btn soft sm" (click)="startMove(r)"><app-icon name="edit" [size]="14" /> Déplacer</button>
                      <button class="btn ghost sm" style="color:var(--danger);border-color:var(--danger)" (click)="askCancel(r)"><app-icon name="trash" [size]="14" /> Annuler</button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      }

      @case ('book') {
        <div class="card">
          @if (moving(); as m) {
            <div class="alert-box warnb" style="margin-bottom:1.2rem">
              <app-icon name="edit" />
              <div>Déplacement du rendez-vous #{{ m.id }} ({{ m.creneau.dateHeure | date: 'dd/MM HH:mm' }}).
                <button class="btn soft sm" style="margin-left:.6rem" (click)="cancelMove()">Annuler le déplacement</button>
              </div>
            </div>
          }

          <div class="steps">
            <span class="s" [class.on]="step() === 1" [class.done]="step() > 1"><i>{{ step() > 1 ? '✓' : '1' }}</i> Spécialité</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 2" [class.done]="step() > 2"><i>{{ step() > 2 ? '✓' : '2' }}</i> Calendrier complet</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 3" [class.done]="step() > 3"><i>{{ step() > 3 ? '✓' : '3' }}</i> Heure</span><span class="sep"></span>
            <span class="s" [class.on]="step() === 4"><i>4</i> Confirmation</span>
          </div>

          @switch (step()) {
            @case (1) {
              <div class="grid g3">
                @for (s of specialites; track s.key) {
                  <div class="spec" [class.on]="specialite() === s.key" (click)="pickSpec(s.key)">
                    <div class="em">{{ s.emoji }}</div>
                    <b>{{ s.label }}</b>
                  </div>
                }
              </div>
            }

            @case (2) {
              @if (loadingSlots()) {
                <div class="skeleton"></div>
              } @else {
                <div class="cal-wrap">
                  <div class="cal-head">
                    <button class="btn soft sm" (click)="prevMonth()">‹ Mois précédent</button>
                    <h2 class="cal-title">{{ monthLabel() }}</h2>
                    <button class="btn soft sm" (click)="nextMonth()">Mois suivant ›</button>
                  </div>

                  <div class="cal-legend">
                    <span><i class="dot avail"></i> Créneaux disponibles</span>
                    <span><i class="dot today"></i> Aujourd'hui</span>
                    <span><i class="dot sel"></i> Jour sélectionné</span>
                  </div>

                  <div class="cal-grid">
                    @for (wd of weekdays; track wd) {
                      <div class="cal-wd">{{ wd }}</div>
                    }
                    @for (cell of calendarCells(); track cell.key) {
                      <button
                        type="button"
                        class="cal-cell"
                        [class.out]="!cell.inMonth"
                        [class.today]="cell.isToday"
                        [class.has-slots]="cell.slotsCount > 0"
                        [class.selected]="day() === cell.key"
                        [disabled]="cell.slotsCount === 0"
                        (click)="pickDay(cell.key)">
                        <span class="cal-num">{{ cell.dayNum }}</span>
                        @if (cell.slotsCount > 0) {
                          <span class="cal-badge">{{ cell.slotsCount }} disp.</span>
                        }
                      </button>
                    }
                  </div>
                </div>
                @if (slots().length === 0) {
                  <div class="alert-box warnb mt">Aucun créneau disponible pour cette spécialité ce mois-ci.</div>
                }
                <button class="btn soft sm mt" (click)="step.set(1)">← Changer de spécialité</button>
              }
            }

            @case (3) {
              <h3 style="margin-bottom:.8rem">Créneaux disponibles le {{ day() | date: 'EEEE d MMMM yyyy' }}</h3>
              <div class="slots-grid row">
                @for (c of slotsOfDay(); track c.id) {
                  <button class="chip" style="padding:.6rem 1.1rem" [class.on]="slot()?.id === c.id" (click)="pickSlot(c)">
                    <b>{{ c.dateHeure | date: 'HH:mm' }}</b> <span class="small" style="opacity:.8">· {{ c.medecin }}</span>
                  </button>
                }
              </div>
              <button class="btn soft sm mt" (click)="step.set(2)">← Retour au calendrier</button>
            }

            @case (4) {
              @if (slot(); as s) {
                <div class="card flat">
                  <div class="row">
                    <div class="kpi"><span class="ico" style="background:linear-gradient(135deg,#f59e0b,#ea580c)"><app-icon name="calendar" [size]="20" /></span></div>
                    <div>
                      <b>{{ s.dateHeure | date: 'EEEE d MMMM yyyy · HH:mm' }}</b>
                      <div class="muted small">{{ s.medecin }} — {{ s.specialite }} · {{ s.dureeMinutes }} min</div>
                    </div>
                  </div>
                </div>
                <label class="field mt">Motif de consultation
                  <input [ngModel]="motif()" (ngModelChange)="motif.set($event)" placeholder="ex. contrôle annuel, douleurs thoraciques…" style="min-width:100%" />
                </label>
                <div class="row mt">
                  <button class="btn soft" (click)="step.set(3)">← Retour</button>
                  <button class="btn" [disabled]="busy()" (click)="confirm()">
                    @if (busy()) { <span class="spinner"></span> } @else { <app-icon name="check" [size]="16" /> }
                    {{ moving() ? 'Confirmer le déplacement' : 'Confirmer le rendez-vous' }}
                  </button>
                </div>
              }
            }
          }
        </div>
      }

      @case ('carnet') {
        <div class="grid g-side">
          <!-- Colonne gauche : Saisie + Graphiques + Historique -->
          <div class="col">
            <div class="card">
              <div class="card-head">
                <h2>Carnet de constantes personnelles</h2>
                <span class="spacer"></span>
                <button class="btn sm" (click)="vitalModalOpen.set(true)">+ Nouvelle mesure</button>
              </div>
              @if (vitalsOrdered().length >= 2) {
                <div class="grid g2">
                  <div>
                    <h3 class="small muted" style="margin-bottom:.4rem">Tension systolique (mmHg)</h3>
                    <app-line-chart [values]="sysSeries()" [labels]="vitalLabels()" color="#ea580c" unit="mmHg" [height]="140" [refLine]="140" />
                  </div>
                  <div>
                    <h3 class="small muted" style="margin-bottom:.4rem">Glycémie (g/L)</h3>
                    <app-line-chart [values]="gluSeries()" [labels]="vitalLabels()" color="#f59e0b" unit="g/L" [height]="140" [refLine]="1.26" />
                  </div>
                </div>
              } @else {
                <div class="alert-box warnb">Ajoutez au moins 2 mesures pour afficher les courbes d'évolution.</div>
              }

              <div class="mt" style="overflow-x:auto">
                <table>
                  <thead><tr><th>Date</th><th>Tension</th><th>Glycémie</th><th>Poids</th><th>FC</th><th>Notes</th><th></th></tr></thead>
                  <tbody>
                    @for (v of personalVitals(); track v.id) {
                      <tr>
                        <td class="small">{{ v.recordedAt | date: 'dd/MM HH:mm' }}</td>
                        <td><b>{{ v.systolic ?? '–' }}/{{ v.diastolic ?? '–' }}</b></td>
                        <td>{{ v.glucose ?? '–' }} g/L</td>
                        <td>{{ v.weight ?? '–' }} kg</td>
                        <td>{{ v.heartRate ?? '–' }} bpm</td>
                        <td class="muted small">{{ v.notes || '–' }}</td>
                        <td><button class="btn soft sm" (click)="deleteVital(v.id)">🗑</button></td>
                      </tr>
                    } @empty {
                      <tr><td colspan="7" class="empty">Aucune mesure enregistrée dans votre carnet.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Colonne droite : Rappels médicaments -->
          <div class="card">
            <div class="card-head">
              <h2>Rappels médicaments du jour</h2>
              <span class="pill" style="background:#0c0c0f;color:#fbbf24">{{ takenCount() }}/{{ medReminders().length }}</span>
            </div>
            <div class="col">
              @for (m of medReminders(); track m.key) {
                <label class="med-reminder" [class.done]="isMedTaken(m.key)">
                  <input type="checkbox" [checked]="isMedTaken(m.key)" (change)="toggleMed(m.key, m.medicament)" />
                  <div>
                    <b>{{ m.medicament }}</b>
                    <div class="muted small">{{ m.posologie }} · {{ m.duree }}</div>
                  </div>
                  <span class="spacer"></span>
                  <span class="pill" [class.ok]="isMedTaken(m.key)">{{ isMedTaken(m.key) ? 'Pris ✓' : 'À prendre' }}</span>
                </label>
              } @empty {
                <div class="empty">Aucun traitement actif dans vos ordonnances.</div>
              }
            </div>
          </div>
        </div>
      }

      @case ('ord') {
        <div class="grid g2">
          @for (o of ordonnances(); track o.id) {
            <div class="card">
              <div class="row">
                <div class="kpi"><span class="ico" style="background:linear-gradient(135deg,#0c0c0f,#ea580c);width:42px;height:42px"><app-icon name="file" /></span></div>
                <div><b>Ordonnance #{{ o.id }}</b><div class="muted small">{{ o.dateEmission | date: 'd MMMM yyyy' }} · {{ o.medecin }}</div></div>
                <span class="spacer"></span>
                <button class="btn soft sm" (click)="downloadOrdPdf(o)">📄 PDF (QR)</button>
              </div>
              <div class="col mt">
                @for (l of o.lignes; track l.medicament) {
                  <div class="row"><app-icon name="pill" [size]="16" /><b>{{ l.medicament }}</b><span class="muted small">{{ l.posologie }}</span><span class="spacer"></span><span class="pill">{{ l.duree }}</span></div>
                }
              </div>
              @if (o.remarques) { <div class="alert-box warnb mt small">{{ o.remarques }}</div> }
            </div>
          } @empty { <div class="card empty" style="grid-column:1/-1"><div class="big">💊</div>Aucune ordonnance enregistrée.</div> }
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
                <div class="row">
                  <button class="btn" [disabled]="!dirty() || !!phoneErr() || !!emailErr() || busy()" (click)="saveProfile()"><app-icon name="check" [size]="16" /> Enregistrer</button>
                  @if (dirty()) { <button class="btn soft" (click)="resetProfile()">Annuler</button> }
                </div>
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

    <!-- POPUP LISTE DES PATIENTS -->
    <app-overlay kind="modal" [open]="patientModalOpen()" (closed)="patientModalOpen.set(false)">
      <div class="modal-head">
        <h2>Liste des patients</h2>
        <input class="input" [ngModel]="patientSearch()" (ngModelChange)="patientSearch.set($event)" placeholder="Rechercher par nom ou ID…" style="min-width:220px" />
      </div>
      <div class="patient-list-scroll mt">
        <table>
          <thead><tr><th>Patient</th><th>ID</th><th>Groupe</th><th>Téléphone</th><th></th></tr></thead>
          <tbody>
            @for (p of filteredPatients(); track p.id) {
              <tr class="click" [class.sel]="patientId() === p.id" (click)="select(p.id); patientModalOpen.set(false)">
                <td><div class="row"><app-avatar [name]="p.prenom + ' ' + p.nom" [size]="30" /><b>{{ p.prenom }} {{ p.nom }}</b></div></td>
                <td><code>{{ p.id }}</code></td>
                <td><span class="pill r-CRITIQUE">{{ p.groupeSanguin || '–' }}</span></td>
                <td class="muted small">{{ p.telephone || '–' }}</td>
                <td><button class="btn sm" [class.soft]="patientId() !== p.id">{{ patientId() === p.id ? 'Sélectionné' : 'Choisir' }}</button></td>
              </tr>
            } @empty { <tr><td colspan="5" class="empty">Aucun patient trouvé.</td></tr> }
          </tbody>
        </table>
      </div>
    </app-overlay>

    <!-- POPUP TÉLÉCONSULTATION (Chat temps réel + Visio WebRTC intégrée) -->
    <app-teleconsult-modal [rdv]="activeTeleconsult()" (closed)="closeTeleconsult()" />

    <!-- POPUP NOUVELLE MESURE CARNET -->
    <app-overlay kind="modal" [open]="vitalModalOpen()" (closed)="vitalModalOpen.set(false)">
      <h2>Ajouter une mesure</h2>
      <div class="grid g2 mt">
        <label class="field">Tension systolique (mmHg)<input type="number" [(ngModel)]="newSys" name="newSys" placeholder="120" /></label>
        <label class="field">Tension diastolique (mmHg)<input type="number" [(ngModel)]="newDia" name="newDia" placeholder="80" /></label>
        <label class="field">Glycémie (g/L)<input type="number" step="0.01" [(ngModel)]="newGlu" name="newGlu" placeholder="0.95" /></label>
        <label class="field">Poids (kg)<input type="number" step="0.1" [(ngModel)]="newWeight" name="newWeight" placeholder="72.5" /></label>
        <label class="field">Fréquence cardiaque (bpm)<input type="number" [(ngModel)]="newHr" name="newHr" placeholder="74" /></label>
        <label class="field">Notes<input type="text" [(ngModel)]="newNotes" name="newNotes" placeholder="À jeun, après effort…" /></label>
      </div>
      <div class="row mt" style="justify-content:flex-end">
        <button class="btn soft" (click)="vitalModalOpen.set(false)">Annuler</button>
        <button class="btn" [disabled]="busy()" (click)="saveVital()">Enregistrer la mesure</button>
      </div>
    </app-overlay>

    <!-- POPUP CONFIRMATION SOS -->
    <app-overlay kind="modal" [open]="sosConfirmOpen()" (closed)="sosConfirmOpen.set(false)">
      <div style="text-align:center">
        <div style="font-size:3rem">🚨</div>
        <h2>Déclencher une alerte SOS d'urgence ?</h2>
        <p class="muted mt-s">Une alerte critique gRPC sera envoyée immédiatement à l'équipe médicale avec votre position GPS et le dispatch d'une ambulance.</p>
        <div class="alert-box warnb mt" style="text-align:left">
          <span>📍 Position détectée : <b>{{ sosGps() }}</b></span>
        </div>
        <div class="row mt" style="justify-content:center">
          <button class="btn soft" (click)="sosConfirmOpen.set(false)">Annuler</button>
          <button class="btn danger" [disabled]="sosSending()" (click)="triggerSos()">
            @if (sosSending()) { <span class="spinner"></span> } Confirmer l'alerte SOS
          </button>
        </div>
      </div>
    </app-overlay>

    <!-- POPUP SUIVI AMBULANCE EN DIRECT -->
    <app-overlay kind="modal" [open]="!!sosExecution()" (closed)="sosExecution.set(null)">
      @if (sosExecution(); as ex) {
        <div>
          <div class="row">
            <span style="font-size:2rem">🚑</span>
            <div>
              <h2>Intervention d'urgence activée</h2>
              <div class="muted small">Workflow #{{ ex.id }} · Position GPS : {{ sosGps() }}</div>
            </div>
            <span class="spacer"></span>
            <span class="pill st-{{ ex.status }}">{{ ex.status }}</span>
          </div>

          <div class="card flat mt">
            <div class="row">
              <div>
                <div class="tiny muted">AMBULANCE ASSIGNÉE</div>
                <b>{{ ex.fiche?.ambulanceImmatriculation || 'SAMU-TUN-190' }}</b>
              </div>
              <span class="spacer"></span>
              <div style="text-align:right">
                <div class="tiny muted">ARRIVÉE ESTIMÉE</div>
                <b style="color:#ea580c; font-size:1.3rem">{{ sosEta() }} min</b>
              </div>
            </div>
          </div>

          <div class="col mt">
            @for (st of ex.steps; track st.name) {
              <div class="row" style="padding:.5rem .75rem; border:1px solid var(--border); border-radius:10px">
                <span class="pill proto p-{{ st.protocol }}">{{ st.protocol }}</span>
                <b>{{ st.name }}</b>
                <span class="spacer"></span>
                <span class="pill st-{{ st.status }}">{{ st.status }}</span>
              </div>
            }
          </div>
          <div class="row mt" style="justify-content:flex-end">
            <button class="btn" (click)="sosExecution.set(null)">Fermer</button>
          </div>
        </div>
      }
    </app-overlay>

    <!-- POPUP CONFIRMATION ANNULATION -->
    <app-overlay kind="modal" [open]="!!toCancel()" (closed)="toCancel.set(null)">
      @if (toCancel(); as r) {
        <h2>Annuler ce rendez-vous ?</h2>
        <p class="muted mt-s">{{ r.creneau.dateHeure | date: 'EEEE d MMMM · HH:mm' }} avec {{ r.creneau.medecin }}. Le créneau sera libéré.</p>
        <div class="row mt" style="justify-content:flex-end">
          <button class="btn soft" (click)="toCancel.set(null)">Conserver</button>
          <button class="btn danger" (click)="doCancel(r)">Oui, annuler</button>
        </div>
      }
    </app-overlay>

    <!-- POPUP SUCCÈS RÉSERVATION -->
    <app-overlay kind="modal" [open]="!!bookedSuccess()" (closed)="bookedSuccess.set(null)">
      @if (bookedSuccess(); as b) {
        <div style="text-align:center; padding:.5rem">
          <div style="font-size:3rem; margin-bottom:.5rem">🎉</div>
          <h2>{{ b.moved ? 'Rendez-vous déplacé !' : 'Rendez-vous confirmé !' }}</h2>
          <p class="muted mt-s">{{ b.date | date: 'EEEE d MMMM yyyy · HH:mm' }} avec <b>{{ b.medecin }}</b></p>
          <button class="btn mt" (click)="bookedSuccess.set(null)">Parfait</button>
        </div>
      }
    </app-overlay>
  `,
  styles: [`
    .patient-banner { background: linear-gradient(135deg, #ffffff 0%, #fff7ed 100%); border: 1px solid #fde68a; }
    .sos-btn { animation: pulse 2s infinite; }
    .steps { display:flex; align-items:center; gap:.5rem; margin-bottom:1.5rem; flex-wrap:wrap; }
    .steps .s { display:flex; align-items:center; gap:.45rem; font-weight:700; font-size:.86rem; color:var(--muted); }
    .steps .s i { width:26px; height:26px; border-radius:50%; display:grid; place-items:center; font-style:normal; background:var(--surface-2); border:1px solid var(--border); }
    .steps .s.on { color:var(--primary); }
    .steps .s.on i { background:linear-gradient(135deg,#f59e0b,#ea580c); color:#fff; border-color:transparent; }
    .steps .s.done i { background:#0c0c0f; color:#fbbf24; border-color:#d4af37; }
    .steps .sep { flex:1; height:2px; background:var(--border); min-width:20px; }

    .spec { border:1.5px solid var(--border); border-radius:14px; padding:1.2rem; text-align:center; cursor:pointer; background:var(--surface); transition:all .2s; }
    .spec:hover { border-color:var(--gold); transform:translateY(-2px); }
    .spec.on { background:#0c0c0f; color:#fbbf24; border-color:#d4af37; }
    .spec .em { font-size:2rem; margin-bottom:.4rem; }

    /* Full Monthly Calendar */
    .cal-wrap { border:1px solid var(--border); border-radius:16px; padding:1.2rem; background:var(--surface-2); }
    .cal-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1rem; }
    .cal-title { margin:0; text-transform:capitalize; font-size:1.15rem; }
    .cal-legend { display:flex; gap:1.2rem; font-size:.78rem; color:var(--muted); margin-bottom:.9rem; flex-wrap:wrap; }
    .cal-legend span { display:inline-flex; align-items:center; gap:.4rem; }
    .cal-legend .dot { width:10px; height:10px; border-radius:50%; display:inline-block; }
    .cal-legend .dot.avail { background:#10b981; }
    .cal-legend .dot.today { border:2px solid #d4af37; }
    .cal-legend .dot.sel { background:#ea580c; }
    .cal-grid { display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:.45rem; }
    .cal-wd { text-align:center; font-size:.74rem; font-weight:700; color:var(--muted); text-transform:uppercase; padding:.35rem 0; }
    .cal-cell { min-height:66px; border-radius:12px; border:1px solid var(--border); background:var(--surface); padding:.45rem; display:flex; flex-direction:column; align-items:flex-start; justify-content:space-between; cursor:pointer; transition:all .15s; text-align:left; }
    .cal-cell.out { opacity:.35; }
    .cal-cell:disabled { cursor:not-allowed; opacity:.45; }
    .cal-cell.has-slots:not(:disabled):hover { border-color:var(--primary); transform:translateY(-1px); }
    .cal-cell.today { border:2px solid #d4af37; }
    .cal-cell.selected { background:linear-gradient(135deg,#f59e0b,#ea580c); color:#fff; border-color:transparent; }
    .cal-num { font-weight:800; font-size:.9rem; }
    .cal-badge { font-size:.68rem; font-weight:700; padding:.12rem .42rem; border-radius:999px; background:#dcfce7; color:#15803d; }
    .cal-cell.selected .cal-badge { background:rgba(255,255,255,0.25); color:#fff; }

    /* Teleconsultation Chat */
    .chat-box { height:320px; overflow-y:auto; padding:1rem; background:var(--surface-2); border:1px solid var(--border); border-radius:14px; display:flex; flex-direction:column; gap:.75rem; }
    .chat-msg { max-width:80%; align-self:flex-start; }
    .chat-msg.me { align-self:flex-end; text-align:right; }
    .chat-meta { font-size:.74rem; color:var(--muted); margin-bottom:.2rem; }
    .chat-bubble { padding:.6rem .95rem; border-radius:14px; background:var(--surface); border:1px solid var(--border); font-size:.9rem; }
    .chat-msg.me .chat-bubble { background:linear-gradient(135deg,#f59e0b,#ea580c); color:#fff; border:0; }

    /* Medication Reminders */
    .med-reminder { display:flex; align-items:center; gap:.75rem; padding:.8rem 1rem; border:1px solid var(--border); border-radius:12px; cursor:pointer; transition:all .15s; background:var(--surface); }
    .med-reminder:hover { border-color:var(--gold); }
    .med-reminder.done { background:#f0fdf4; border-color:#bbf7d0; }
    .med-reminder input { width:18px; height:18px; accent-color:#ea580c; }

    .modal-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; }
    .patient-list-scroll { max-height:60vh; overflow-y:auto; border:1px solid var(--border); border-radius:12px; }
    .err { color:var(--danger); font-size:.78rem; }
  `]
})
export class Portal {
  private api = inject(PortalService);
  private toast = inject(ToastService);
  private wf = inject(WorkflowService);
  private destroyRef = inject(DestroyRef);
  auth = inject(AuthService);

  weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  specialites = [
    { key: 'Medecine generale', label: 'Médecine générale', emoji: '🩺' },
    { key: 'Cardiologie', label: 'Cardiologie', emoji: '❤️' },
    { key: 'Pneumologie', label: 'Pneumologie', emoji: '🫁' },
    { key: 'Endocrinologie', label: 'Endocrinologie', emoji: '🧬' },
    { key: 'Gynecologie', label: 'Gynécologie', emoji: '🤰' },
  ];

  tab = signal<Tab>('rdv');
  patients = signal<Patient[]>([]);
  patientId = signal('');
  patientModalOpen = signal(false);
  patientSearch = signal('');
  rdvs = signal<RendezVous[]>([]);
  ordonnances = signal<Ordonnance[]>([]);
  personalVitals = signal<PersonalVital[]>([]);
  error = signal('');
  busy = signal(false);

  // reservation & full calendar
  step = signal(1);
  specialite = signal('');
  slots = signal<Creneau[]>([]);
  loadingSlots = signal(false);
  calendarMonth = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  day = signal('');
  slot = signal<Creneau | null>(null);
  motif = signal('');
  moving = signal<RendezVous | null>(null);
  toCancel = signal<RendezVous | null>(null);
  bookedSuccess = signal<{ date: string; medecin: string; moved: boolean } | null>(null);

  // teleconsultation chat & visio
  activeTeleconsult = signal<RendezVous | null>(null);

  // carnet de constantes + rappels
  vitalModalOpen = signal(false);
  newSys: number | null = 120;
  newDia: number | null = 80;
  newGlu: number | null = 0.95;
  newWeight: number | null = 72;
  newHr: number | null = 74;
  newNotes = '';
  takenMap = signal<Record<string, boolean>>({});

  // SOS urgence
  sosConfirmOpen = signal(false);
  sosSending = signal(false);
  sosGps = signal('36.8065° N, 10.1815° E (Tunis)');
  sosExecution = signal<WorkflowExecution | null>(null);
  sosEta = signal(8);
  private etaTimer?: ReturnType<typeof setInterval>;

  // profil
  phone = signal(''); email = signal(''); adresse = signal('');

  patient = computed(() => this.patients().find((p) => p.id === this.patientId()) ?? null);
  filteredPatients = computed(() => {
    const q = this.patientSearch().trim().toLowerCase();
    if (!q) return this.patients();
    return this.patients().filter((p) => `${p.prenom} ${p.nom} ${p.id}`.toLowerCase().includes(q));
  });
  upcoming = computed(() => this.rdvs().filter((r) => r.statut === 'PLANIFIE' || r.statut === 'URGENCE'));

  vitalsOrdered = computed(() => [...this.personalVitals()].reverse());
  vitalLabels = computed(() => this.vitalsOrdered().map((v) => new Date(v.recordedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })));
  sysSeries = computed(() => this.vitalsOrdered().map((v) => v.systolic ?? null));
  gluSeries = computed(() => this.vitalsOrdered().map((v) => v.glucose ?? null));

  medReminders = computed(() => {
    const out: { key: string; medicament: string; posologie: string; duree: string }[] = [];
    for (const o of this.ordonnances()) {
      for (const l of o.lignes) {
        out.push({ key: `${o.id}-${l.medicament}`, medicament: l.medicament, posologie: l.posologie, duree: l.duree });
      }
    }
    return out;
  });
  takenCount = computed(() => this.medReminders().filter((m) => this.isMedTaken(m.key)).length);

  slotCountsByDay = computed(() => {
    const m = new Map<string, number>();
    for (const c of this.slots()) {
      const k = c.dateHeure.slice(0, 10);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  });
  monthLabel = computed(() => this.calendarMonth().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
  calendarCells = computed<CalendarCell[]>(() => {
    const base = this.calendarMonth();
    const year = base.getFullYear();
    const month = base.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - startOffset);
    const todayKey = new Date().toISOString().slice(0, 10);
    const counts = this.slotCountsByDay();
    const cells: CalendarCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ key, dayNum: d.getDate(), inMonth: d.getMonth() === month, isToday: key === todayKey, slotsCount: counts.get(key) ?? 0 });
    }
    return cells;
  });
  slotsOfDay = computed(() => this.slots().filter((c) => c.dateHeure.startsWith(this.day())));
  dirty = computed(() => { const p = this.patient(); return !!p && (this.phone() !== (p.telephone ?? '') || this.email() !== (p.email ?? '') || this.adresse() !== (p.adresse ?? '')); });
  phoneErr = computed(() => (this.phone() && !PHONE.test(this.phone()) ? 'Numéro invalide (8 à 15 chiffres, + et espaces autorisés)' : ''));
  emailErr = computed(() => (this.email() && !EMAIL.test(this.email()) ? 'Adresse e-mail invalide' : ''));

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.closeTeleconsult();
      if (this.etaTimer) clearInterval(this.etaTimer);
    });
    this.api.patients().subscribe({
      next: (p) => {
        this.patients.set(p);
        const userPatId = this.auth.currentPatientId();
        if (this.auth.isPatient() && userPatId) {
          this.select(userPatId);
        } else if (p.length) {
          this.select(p[0].id);
        }
      },
      error: () => this.error.set('Service REST indisponible (via la gateway).'),
    });
  }

  select(id: string): void {
    this.patientId.set(id);
    this.cancelMove();
    this.resetProfile();
    this.loadTakenMap(id);
    this.api.rendezVous(id).subscribe((r) => this.rdvs.set(r));
    this.api.ordonnances(id).subscribe((o) => this.ordonnances.set(o));
    this.api.personalVitals(id).subscribe({ next: (v) => this.personalVitals.set(v), error: () => this.personalVitals.set([]) });
  }
  private refresh(): void { this.api.rendezVous(this.patientId()).subscribe((r) => this.rdvs.set(r)); }

  // ---- Calendrier & RDV ----
  prevMonth(): void { const m = this.calendarMonth(); this.calendarMonth.set(new Date(m.getFullYear(), m.getMonth() - 1, 1)); }
  nextMonth(): void { const m = this.calendarMonth(); this.calendarMonth.set(new Date(m.getFullYear(), m.getMonth() + 1, 1)); }

  pickSpec(key: string): void {
    this.specialite.set(key); this.day.set(''); this.slot.set(null); this.loadingSlots.set(true); this.step.set(2);
    this.api.creneaux(key).subscribe({
      next: (s) => {
        this.slots.set(s); this.loadingSlots.set(false);
        if (s.length) {
          const firstDate = new Date(s[0].dateHeure);
          this.calendarMonth.set(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1));
        }
      },
      error: () => { this.loadingSlots.set(false); this.toast.error('Créneaux indisponibles'); }
    });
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
      next: () => {
        this.busy.set(false);
        this.bookedSuccess.set({ date: s.dateHeure, medecin: s.medecin, moved: !!m });
        this.toast.success(m ? 'Rendez-vous déplacé' : 'Rendez-vous confirmé', s.medecin);
        this.cancelMove(); this.refresh(); this.tab.set('rdv');
      },
      error: (e) => { this.busy.set(false); this.fail(e); this.pickSpec(this.specialite()); },
    });
  }
  askCancel(r: RendezVous): void { this.toCancel.set(r); }
  doCancel(r: RendezVous): void {
    this.api.cancel(r.id).subscribe({ next: () => { this.toCancel.set(null); this.toast.success('Rendez-vous annulé', 'Le créneau a été libéré'); this.refresh(); }, error: (e) => this.fail(e) });
  }

  // ---- Téléconsultation (Chat SSE + Visio WebRTC intégrée) ----
  openTeleconsult(r: RendezVous): void {
    this.activeTeleconsult.set(r);
  }
  closeTeleconsult(): void {
    this.activeTeleconsult.set(null);
  }

  // ---- Carnet & Rappels ----
  saveVital(): void {
    const id = this.patientId(); if (!id) return;
    this.busy.set(true);
    this.api.addPersonalVital(id, {
      systolic: this.newSys ?? undefined,
      diastolic: this.newDia ?? undefined,
      glucose: this.newGlu ?? undefined,
      weight: this.newWeight ?? undefined,
      heartRate: this.newHr ?? undefined,
      notes: this.newNotes || undefined,
    }).subscribe({
      next: (v) => {
        this.busy.set(false);
        this.personalVitals.update((l) => [v, ...l]);
        this.vitalModalOpen.set(false);
        this.newNotes = '';
        this.toast.success('Mesure enregistrée', 'Votre carnet a été mis à jour.');
      },
      error: (e) => { this.busy.set(false); this.fail(e); },
    });
  }
  deleteVital(vitalId: number): void {
    this.api.deletePersonalVital(this.patientId(), vitalId).subscribe({
      next: () => {
        this.personalVitals.update((l) => l.filter((v) => v.id !== vitalId));
        this.toast.info('Mesure supprimée');
      },
      error: (e) => this.fail(e),
    });
  }
  private todayStorageKey(patId: string): string {
    return `shc_meds_${patId}_${new Date().toISOString().slice(0, 10)}`;
  }
  private loadTakenMap(patId: string): void {
    try {
      const raw = localStorage.getItem(this.todayStorageKey(patId));
      this.takenMap.set(raw ? JSON.parse(raw) : {});
    } catch { this.takenMap.set({}); }
  }
  isMedTaken(key: string): boolean { return !!this.takenMap()[key]; }
  toggleMed(key: string, medName: string): void {
    const next = { ...this.takenMap(), [key]: !this.takenMap()[key] };
    this.takenMap.set(next);
    localStorage.setItem(this.todayStorageKey(this.patientId()), JSON.stringify(next));
    if (next[key]) this.toast.success('Prise confirmée', medName);
  }

  // ---- PDF Ordonnance ----
  downloadOrdPdf(o: Ordonnance): void {
    downloadOrdonnancePdf(o, this.patient());
    this.toast.success(`Ordonnance #${o.id} prête`, 'Enregistrez en PDF depuis la fenêtre d\'impression.');
  }

  // ---- SOS Urgence ----
  openSosConfirm(): void {
    this.sosConfirmOpen.set(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => this.sosGps.set(`${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E (GPS)`),
        () => this.sosGps.set('36.8065° N, 10.1815° E (Tunis — simulé)'),
        { timeout: 2500 },
      );
    }
  }
  triggerSos(): void {
    const id = this.patientId(); if (!id) return;
    this.sosSending.set(true);
    this.wf.trigger({
      patientId: id,
      type: 'SOS_PATIENT',
      severity: 'CRITICAL',
      message: `Alerte SOS déclenchée par le patient (GPS: ${this.sosGps()})`,
      measuredValue: 1,
      unit: 'SOS',
    }).subscribe({
      next: (ex) => {
        this.sosSending.set(false);
        this.sosConfirmOpen.set(false);
        this.sosExecution.set(ex);
        this.sosEta.set(ex.fiche?.ambulanceEta ?? 8);
        if (this.etaTimer) clearInterval(this.etaTimer);
        this.etaTimer = setInterval(() => this.sosEta.update((n) => (n > 1 ? n - 1 : 1)), 60000);
        this.toast.error('SOS envoyé !', 'Les secours et votre médecin ont été alertés.');
      },
      error: (e) => { this.sosSending.set(false); this.fail(e); },
    });
  }

  // ---- Profil ----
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
