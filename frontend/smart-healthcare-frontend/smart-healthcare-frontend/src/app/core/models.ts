// ---------- REST (portail patient) ----------
export interface Patient {
  id: string; nom: string; prenom: string; dateNaissance?: string;
  telephone?: string; email?: string; adresse?: string; groupeSanguin?: string;
}
export interface Creneau {
  id: number; medecin: string; specialite: string; dateHeure: string; dureeMinutes: number; disponible: boolean;
}
export interface RendezVous {
  id: number; patientId: string; creneau: Creneau; motif?: string; statut: string; urgent: boolean; creeLe: string;
}
export interface LigneOrdonnance { medicament: string; posologie: string; duree: string; }
export interface Ordonnance {
  id: number; patientId: string; medecin: string; dateEmission: string; remarques?: string; lignes: LigneOrdonnance[];
}
export interface ConsultationMessage {
  id: number; rendezVousId: number; senderName: string; senderRole: string; content: string; sentAt: string;
}
export interface PersonalVital {
  id: number; patientId: string; systolic?: number; diastolic?: number; glucose?: number; weight?: number; heartRate?: number; notes?: string; recordedAt: string;
}

// ---------- SOAP (assurance) ----------
export interface DroitsCnam {
  patientId: string; nomComplet: string; matriculeCnam: string; codeVignette: string;
  droitsOuverts: boolean; statutDroits: string; dateFinDroits: string;
  codeActe: string; libelleActe: string; tarifConventionne: string;
  tauxRemboursement: number; montantRembourse: string; resteACharge: string; message: string;
}
export interface FeuilleSoins {
  numero: string; patientId: string; codeActe: string; libelleActe: string; praticien: string; dateSoins: string;
  quantite: number; montantTotal: string; tauxApplique: number; montantRembourse: string; resteACharge: string;
  signature: string; statut: string;
}
export interface Historique { patientId: string; nomComplet: string; totalRembourse: string; feuilles: FeuilleSoins[]; }
export interface Garantie {
  codeActe: string; libelleActe: string; tarifConventionne: string; tauxRemboursement: number;
  montantRembourse: string; resteACharge: string;
}
export interface Comparaison {
  patientId: string; garantie1: Garantie; garantie2: Garantie;
  meilleureCouverture: string; differenceRemboursement: string; commentaire: string;
}
export interface SoapExchange<T> { result: T; requestXml: string; responseXml: string; }

// ---------- GraphQL (tableau de bord) ----------
export type NiveauRisque = 'FAIBLE' | 'MODERE' | 'ELEVE' | 'CRITIQUE';
export interface Constante {
  mesureLe: string; frequenceCardiaque?: number; spo2?: number; temperature?: number;
  tensionSystolique?: number; tensionDiastolique?: number;
}
export interface AlerteDash { id: string; type: string; gravite: string; message?: string; creeLe: string; traitee: boolean; patient?: { id: string; nomComplet: string }; }
export interface DashPatient {
  id: string; nomComplet: string; age: number; sexe?: string; service: string; pathologie?: string;
  niveauRisque: NiveauRisque; adresse?: string; telephone?: string;
  derniereConstante?: Constante; constantes?: Constante[]; alertes?: AlerteDash[];
  traitements?: { medicament: string; posologie?: string }[];
  soins?: { id: string; date: string; type: string; description?: string; praticien?: string }[];
  resumeSoins?: { total: number; derniereDate?: string; parType: { libelle: string; nombre: number }[] };
}
export interface Compte { libelle: string; nombre: number; }
export interface Statistiques { totalPatients: number; alertesNonTraitees: number; parNiveauRisque: Compte[]; parService: Compte[]; }
export interface Fiche {
  id: string; alerteType: string; gravite: string; valeurMesuree?: number; unite?: string; statut: string;
  priseEnChargeCnam?: boolean; tauxRemboursement?: number; feuilleSoinsNumero?: string;
  rendezVousId?: number; medecinAssigne?: string; creneauDateHeure?: string;
  ambulanceDispatchee: boolean; ambulanceImmatriculation?: string; ambulanceEta?: number;
  recommandations?: string; creeLe: string; patient: DashPatient;
}

// ---------- Orchestrateur ----------
export interface AlertEvent {
  alertId: string; patientId: string; type: string; severity: 'MODERATE' | 'HIGH' | 'CRITICAL';
  message: string; measuredValue: number; unit: string; timestampMs: number;
  vitals?: Vitals | null;
}
export interface Vitals { heartRate: number; spo2: number; temperature: number; systolic: number; diastolic: number; fallDetected: boolean; }
export interface WorkflowStep { name: string; protocol: 'gRPC' | 'SOAP' | 'REST' | 'GraphQL'; status: 'RUNNING' | 'SUCCESS' | 'FAILED' | 'SKIPPED'; detail?: string; durationMs: number; }
export interface WorkflowExecution {
  id: string; startedAt: string; finishedAt?: string; status: 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';
  alert: AlertEvent; steps: WorkflowStep[]; fiche?: Fiche | null;
  acknowledgementStatus?: 'PENDING' | 'IN_PROGRESS' | 'CLOSED';
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  medicalNotes?: string;
}
export type HealthMap = Record<string, 'UP' | 'DOWN'>;
