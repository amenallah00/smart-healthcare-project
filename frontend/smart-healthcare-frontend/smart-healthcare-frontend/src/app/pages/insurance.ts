import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InsuranceService } from '../core/insurance.service';
import { Comparaison, DroitsCnam, FeuilleSoins, Historique, Patient, SoapExchange } from '../core/models';
import { PortalService } from '../core/portal.service';
import { ToastService } from '../core/toast.service';
import { AuthService } from '../core/auth.service';
import { downloadFeuilleSoinsPdf } from '../core/pdf.util';
import { Avatar, Gauge, Icon, Overlay } from '../ui/components';

type Op = 'droits' | 'feuille' | 'histo' | 'compare';

/** Service 1 (SOAP) : droits CNAM, feuilles de soins certifiees, historique, comparaison de garanties. */
@Component({
  selector: 'app-insurance',
  imports: [FormsModule, DatePipe, Icon, Avatar, Gauge, Overlay],
  template: `
    <div class="page-head">
      <div><h1>Assurance maladie (CNAM)</h1><p class="sub">Système institutionnel certifié · <span class="pill proto p-SOAP">SOAP</span></p></div>
      <span class="spacer"></span>
      @if (!auth.isPatient()) {
        <button class="btn dark" (click)="patientModalOpen.set(true)">
          <app-icon name="user" [size]="16" /> Liste des patients ({{ patients().length }})
        </button>
      }
    </div>

    <div class="grid g-side">
      <div class="card">
        @if (!auth.isPatient()) {
          <div class="card-head">
            <h2>1. Assuré sélectionné</h2>
            <span class="spacer"></span>
            <button class="btn soft sm" (click)="patientModalOpen.set(true)">Changer</button>
          </div>
          @if (selectedPatient(); as sp) {
            <div class="row" style="padding:.7rem 1rem;background:var(--surface-2);border-radius:12px;border:1px solid var(--border)">
              <app-avatar [name]="sp.prenom + ' ' + sp.nom" [size]="34" />
              <div><b>{{ sp.prenom }} {{ sp.nom }}</b><div class="muted tiny">ID : {{ sp.id }}</div></div>
            </div>
          } @else {
            <div class="muted small">Patient : <b>{{ patientId() }}</b></div>
          }
        } @else {
          <div class="alert-box okb" style="margin-bottom: 1rem">
            <app-icon name="user" />
            <div>Dossier assuré connecté : <b>{{ patientId() }}</b> (Vos droits & feuilles de soins sont vérifiés pour votre compte personnel)</div>
          </div>
        }
        <div class="card-head mt"><h2>2. Acte médical</h2><span class="muted small">taux de base · tarif conventionné</span></div>
        <div class="row" style="gap:.5rem">
          @for (a of actes; track a.code) {
            <button class="chip" [class.on]="acte() === a.code" (click)="acte.set(a.code)" [title]="a.label"><b>{{ a.code }}</b> <span style="opacity:.8">{{ a.taux }}% · {{ a.tarif }} TND</span></button>
          }
        </div>
        <div class="card-head mt"><h2>3. Opération SOAP</h2></div>
        <div class="seg">
          <button [class.on]="op() === 'droits'" (click)="op.set('droits')">verifierDroits</button>
          <button [class.on]="op() === 'feuille'" (click)="op.set('feuille')">emettreFeuille</button>
          <button [class.on]="op() === 'histo'" (click)="op.set('histo')">consulterHistorique</button>
          <button [class.on]="op() === 'compare'" (click)="op.set('compare')">comparerGaranties</button>
        </div>
        @if (op() === 'compare') {
          <div class="mt"><span class="tiny bold muted" style="text-transform:uppercase">Acte à comparer</span>
            <div class="row mt-s" style="gap:.5rem">@for (a of actes; track a.code) { <button class="chip" [class.on]="acte2() === a.code" (click)="acte2.set(a.code)"><b>{{ a.code }}</b></button> }</div></div>
        }
        <div class="row mt"><button class="btn" [disabled]="loading()" (click)="run()">@if (loading()) { <span class="spinner"></span> } @else { <app-icon name="play" [size]="16" /> } Envoyer la requête SOAP</button></div>
      </div>

      <div class="card">
        <div class="card-head"><h2>Échange SOAP brut</h2>
          @if (xml()) { <span class="spacer"></span><button class="btn soft sm" (click)="copy()"><app-icon name="copy" [size]="14" /> Copier</button> }</div>
        @if (xml(); as x) {
          <div class="seg"><button [class.on]="xmlTab() === 'req'" (click)="xmlTab.set('req')">Requête</button><button [class.on]="xmlTab() === 'res'" (click)="xmlTab.set('res')">Réponse</button></div>
          <pre class="code mt-s">{{ xmlTab() === 'req' ? x.req : x.res }}</pre>
        } @else { <div class="empty"><div class="big">📨</div>Envoyez une requête pour inspecter les enveloppes XML.</div> }
      </div>
    </div>

    @if (error()) { <div class="alert-box err mt"><app-icon name="alert" /> {{ error() }}</div> }

    <!-- ===================== Résultats ===================== -->
    @if (droits(); as d) {
      <div class="card mt">
        <div class="alert-box" [class.okb]="d.droitsOuverts" [class.err]="!d.droitsOuverts"><app-icon [name]="d.droitsOuverts ? 'check' : 'alert'" [size]="20" /><div><b>{{ d.droitsOuverts ? 'Droits ouverts' : 'Droits fermés' }}</b> — {{ d.message }}</div></div>
        <div class="grid g3 mt">
          <div class="col" style="align-items:center"><app-gauge [value]="d.tauxRemboursement" [color]="d.tauxRemboursement >= 80 ? 'var(--ok)' : d.tauxRemboursement > 0 ? 'var(--warn)' : 'var(--danger)'" label="remboursé" [size]="150" /></div>
          <div>
            <h3>Répartition du coût</h3>
            <div class="bar-stack mt-s"><i style="background:var(--ok)" [style.width.%]="pct(d.montantRembourse, d.tarifConventionne)"></i><i style="background:var(--danger)" [style.width.%]="100 - pct(d.montantRembourse, d.tarifConventionne)"></i></div>
            <div class="row mt-s small"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--ok)"></i> CNAM {{ d.montantRembourse }} TND</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--danger)"></i> Patient {{ d.resteACharge }} TND</span></div>
            <p class="muted small mt-s">Tarif conventionné : <b>{{ d.tarifConventionne }} TND</b> ({{ d.codeActe }} — {{ d.libelleActe }})</p>
          </div>
          <dl class="kv" style="grid-template-columns:110px 1fr"><dt>Assuré</dt><dd>{{ d.nomComplet }}</dd><dt>Matricule</dt><dd>{{ d.matriculeCnam }}</dd><dt>Vignette</dt><dd>{{ d.codeVignette }}</dd><dt>Statut</dt><dd><span class="pill st-{{ d.droitsOuverts ? 'UP' : 'DOWN' }}">{{ d.statutDroits }}</span></dd><dt>Valable jusqu'au</dt><dd>{{ d.dateFinDroits }}</dd></dl>
        </div>
      </div>
    }

    @if (feuille(); as f) {
      <div class="receipt mt" style="max-width:640px">
        <span class="stamp" [class.ok]="f.statut === 'CERTIFIEE'" [class.bad]="f.statut !== 'CERTIFIEE'">{{ f.statut === 'CERTIFIEE' ? 'CERTIFIÉE' : 'REFUSÉE' }}</span>
        <h2>Feuille de soins</h2><div class="muted small">N° {{ f.numero }} · {{ f.dateSoins | date: 'dd/MM/yyyy HH:mm' }}</div>
        <div class="divider"></div>
        <div class="row"><b>{{ f.codeActe }}</b> {{ f.libelleActe }}<span class="spacer"></span>× {{ f.quantite }}</div>
        <div class="muted small">Praticien : {{ f.praticien }}</div>
        <div class="divider"></div>
        <div class="row"><span>Montant total</span><span class="spacer"></span><b>{{ f.montantTotal }} TND</b></div>
        <div class="row"><span>Taux appliqué</span><span class="spacer"></span><b>{{ f.tauxApplique }} %</b></div>
        <div class="row" style="color:var(--ok)"><span>Remboursé CNAM</span><span class="spacer"></span><b>{{ f.montantRembourse }} TND</b></div>
        <div class="row"><span>Reste à charge</span><span class="spacer"></span><b>{{ f.resteACharge }} TND</b></div>
        <div class="divider"></div>
        <div class="tiny muted">Signature SHA-256</div><code style="word-break:break-all;font-size:.72rem">{{ f.signature }}</code>
        <div class="row mt"><button class="btn soft sm" (click)="copyText(f.signature)"><app-icon name="copy" [size]="14" /> Copier la signature</button><button class="btn sm no-print" (click)="downloadPdf(f)"><app-icon name="file" [size]="14" /> Télécharger PDF (QR)</button><button class="btn soft sm no-print" (click)="print()"><app-icon name="print" [size]="14" /> Imprimer</button></div>
      </div>
    }

    @if (histo(); as h) {
      <div class="card mt">
        <div class="card-head"><h2>Historique certifié — {{ h.nomComplet }}</h2><span class="spacer"></span><span class="pill ok">Total remboursé : {{ h.totalRembourse }} TND</span></div>
        <table>
          <thead><tr><th>N°</th><th>Date</th><th>Acte</th><th>Praticien</th><th>Taux</th><th>Remboursé</th><th>Statut</th><th>PDF</th></tr></thead>
          <tbody>
            @for (f of h.feuilles; track f.numero) {
              <tr><td><code>{{ f.numero }}</code></td><td>{{ f.dateSoins | date: 'dd/MM/yyyy' }}</td><td><b>{{ f.codeActe }}</b> <span class="muted small">{{ f.libelleActe }}</span></td><td>{{ f.praticien }}</td><td>{{ f.tauxApplique }} %</td><td>{{ f.montantRembourse }} TND</td><td><span class="pill st-{{ f.statut }}">{{ f.statut }}</span></td><td><button class="btn soft sm" (click)="downloadPdf(f)">📄 PDF</button></td></tr>
            } @empty { <tr><td colspan="8" class="empty">Aucune feuille de soins.</td></tr> }
          </tbody>
        </table>
      </div>
    }

    @if (cmp(); as c) {
      <div class="card mt">
        <div class="card-head"><h2>Comparaison des garanties</h2><span class="spacer"></span><span class="pill ok"><app-icon name="check" [size]="12" /> {{ c.meilleureCouverture === 'EGALE' ? 'Couverture égale' : 'Meilleure : ' + c.meilleureCouverture }}</span></div>
        <div class="grid g2">
          @for (g of [c.garantie1, c.garantie2]; track g.codeActe) {
            <div class="card flat" [style.borderColor]="c.meilleureCouverture === g.codeActe ? 'var(--ok)' : ''">
              <div class="row"><app-gauge [value]="g.tauxRemboursement" [size]="110" label="remboursé" [color]="g.tauxRemboursement >= 80 ? 'var(--ok)' : 'var(--warn)'" />
                <div><h3>{{ g.codeActe }}</h3><div class="muted small">{{ g.libelleActe }}</div></div></div>
              <div class="bar-stack mt"><i style="background:var(--ok)" [style.width.%]="pct(g.montantRembourse, g.tarifConventionne)"></i></div>
              <div class="row mt-s small"><span>Tarif {{ g.tarifConventionne }}</span><span class="spacer"></span><span style="color:var(--ok)">CNAM {{ g.montantRembourse }}</span><span style="color:var(--danger)">Reste {{ g.resteACharge }}</span></div>
            </div>
          }
        </div>
        <p class="mt small">{{ c.commentaire }} — écart de remboursement : <b>{{ c.differenceRemboursement }} TND</b></p>
      </div>
    }

    <app-overlay kind="modal" [open]="patientModalOpen()" (closed)="patientModalOpen.set(false)">
      <div class="row" style="justify-content:space-between; margin-bottom:1rem">
        <h2>Liste des patients assurés</h2>
        <input class="input" [ngModel]="patientSearch()" (ngModelChange)="patientSearch.set($event)" placeholder="Rechercher…" style="min-width:200px" />
      </div>
      <div style="max-height:55vh; overflow-y:auto; border:1px solid var(--border); border-radius:12px">
        <table>
          <thead><tr><th>Patient</th><th>ID</th><th>Groupe</th><th></th></tr></thead>
          <tbody>
            @for (p of filteredPatients(); track p.id) {
              <tr class="click" [class.sel]="patientId() === p.id" (click)="patientId.set(p.id); patientModalOpen.set(false)">
                <td><div class="row"><app-avatar [name]="p.prenom + ' ' + p.nom" [size]="28" /><b>{{ p.prenom }} {{ p.nom }}</b></div></td>
                <td><code>{{ p.id }}</code></td>
                <td><span class="pill r-CRITIQUE">{{ p.groupeSanguin || '–' }}</span></td>
                <td><button class="btn sm" [class.soft]="patientId() !== p.id">{{ patientId() === p.id ? 'Actif' : 'Choisir' }}</button></td>
              </tr>
            } @empty { <tr><td colspan="4" class="empty">Aucun patient trouvé.</td></tr> }
          </tbody>
        </table>
      </div>
    </app-overlay>`,
})
export class Insurance {
  private api = inject(InsuranceService);
  private portal = inject(PortalService);
  private toast = inject(ToastService);
  auth = inject(AuthService);

  /** Pre-selection via /assurance?patient=PAT-001 */
  patient = input<string | undefined>();

  actes = [
    { code: 'C', label: 'Consultation généraliste', taux: 80, tarif: 35 }, { code: 'CS', label: 'Consultation spécialiste', taux: 80, tarif: 45 },
    { code: 'V', label: 'Visite à domicile', taux: 80, tarif: 50 }, { code: 'UR', label: "Consultation d'urgence", taux: 80, tarif: 80 },
    { code: 'ECG', label: 'Électrocardiogramme', taux: 80, tarif: 40 }, { code: 'K15', label: 'Acte chirurgical K15', taux: 80, tarif: 120 },
    { code: 'B50', label: 'Biologie B50', taux: 50, tarif: 40 }, { code: 'Z30', label: 'Radiologie Z30', taux: 50, tarif: 60 },
  ];
  patients = signal<Patient[]>([]);
  patientId = signal('PAT-001'); acte = signal('CS'); acte2 = signal('B50');
  patientModalOpen = signal(false);
  patientSearch = signal('');
  selectedPatient = computed(() => this.patients().find((p) => p.id === this.patientId()) ?? null);
  filteredPatients = computed(() => {
    const q = this.patientSearch().trim().toLowerCase();
    if (!q) return this.patients();
    return this.patients().filter((p) => `${p.prenom} ${p.nom} ${p.id}`.toLowerCase().includes(q));
  });
  op = signal<Op>('droits');
  loading = signal(false); error = signal('');
  droits = signal<DroitsCnam | null>(null); feuille = signal<FeuilleSoins | null>(null);
  histo = signal<Historique | null>(null); cmp = signal<Comparaison | null>(null);
  xml = signal<{ req: string; res: string } | null>(null);
  xmlTab = signal<'req' | 'res'>('req');
  readonly hasResult = computed(() => !!(this.droits() || this.feuille() || this.histo() || this.cmp()));

  constructor() {
    this.portal.patients().subscribe({
      next: (p) => {
        this.patients.set(p);
        const userPatId = this.auth.currentPatientId();
        if (this.auth.isPatient() && userPatId) {
          this.patientId.set(userPatId);
        } else if (p.length && !this.patientId()) {
          this.patientId.set(p[0].id);
        }
      },
      error: () => undefined
    });
    effect(() => { const p = this.patient(); if (p) this.patientId.set(p); });
  }

  pct(part: string, total: string): number { const t = +total; return t > 0 ? Math.round((+part / t) * 100) : 0; }

  run(): void {
    this.error.set(''); this.loading.set(true);
    this.droits.set(null); this.feuille.set(null); this.histo.set(null); this.cmp.set(null);
    const done = <T>(x: SoapExchange<T>, set: (v: T) => void) => {
      set(x.result); this.loading.set(false);
      this.xml.set({ req: pretty(x.requestXml), res: pretty(x.responseXml) });
    };
    const err = (e: Error) => { this.loading.set(false); this.error.set(e.message); this.toast.error('Échec SOAP', e.message); };
    const p = this.patientId(), a = this.acte();
    switch (this.op()) {
      case 'droits': this.api.verifierDroits(p, a).subscribe({ next: (x) => done(x, (v) => this.droits.set(v)), error: err }); break;
      case 'feuille': this.api.emettreFeuille(p, a, 'Dr. Démo').subscribe({ next: (x) => { done(x, (v) => this.feuille.set(v)); this.toast.success('Feuille de soins émise'); }, error: err }); break;
      case 'histo': this.api.historique(p).subscribe({ next: (x) => done(x, (v) => this.histo.set(v)), error: err }); break;
      case 'compare': this.api.comparer(p, a, this.acte2()).subscribe({ next: (x) => done(x, (v) => this.cmp.set(v)), error: err }); break;
    }
  }

  copy(): void { const x = this.xml(); if (x) this.copyText(this.xmlTab() === 'req' ? x.req : x.res); }
  copyText(t: string): void { void navigator.clipboard?.writeText(t).then(() => this.toast.info('Copié dans le presse-papiers')); }
  downloadPdf(f: FeuilleSoins): void { downloadFeuilleSoinsPdf(f); this.toast.success('Feuille de soins prête', 'Enregistrez en PDF depuis la fenêtre d\'impression.'); }
  print(): void { window.print(); }
}

/** Indentation simple du XML pour l'affichage. */
function pretty(xml: string): string {
  let depth = 0;
  return xml.replace(/></g, '>\n<').split('\n').map((line) => {
    if (/^<\//.test(line)) depth = Math.max(0, depth - 1);
    const out = '  '.repeat(depth) + line;
    if (/^<[^!?/][^>]*[^/]>$/.test(line) && !/<\/.+>$/.test(line)) depth++;
    return out;
  }).join('\n');
}
