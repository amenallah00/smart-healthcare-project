import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { ConsultationMessage, Creneau, LigneOrdonnance, Ordonnance, Patient, PersonalVital, RendezVous } from './models';

/** Service 2 - REST via la gateway : /api/portal/** */
@Injectable({ providedIn: 'root' })
export class PortalService {
  private http = inject(HttpClient);
  private base = `${API_URL}/api/portal`;

  patients(): Observable<Patient[]> { return this.http.get<Patient[]>(`${this.base}/patients`); }
  updatePatient(id: string, body: Partial<Patient>): Observable<Patient> {
    return this.http.put<Patient>(`${this.base}/patients/${id}`, body);
  }

  creneaux(specialite?: string): Observable<Creneau[]> {
    let params = new HttpParams().set('disponible', true);
    if (specialite) params = params.set('specialite', specialite);
    return this.http.get<Creneau[]>(`${this.base}/creneaux`, { params });
  }

  rendezVous(patientId?: string): Observable<RendezVous[]> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    return this.http.get<RendezVous[]>(`${this.base}/rendez-vous`, { params });
  }
  book(patientId: string, creneauId: number, motif: string): Observable<RendezVous> {
    return this.http.post<RendezVous>(`${this.base}/rendez-vous`, { patientId, creneauId, motif });
  }
  modify(id: number, body: { creneauId?: number; motif?: string }): Observable<RendezVous> {
    return this.http.put<RendezVous>(`${this.base}/rendez-vous/${id}`, body);
  }
  cancel(id: number): Observable<RendezVous> { return this.http.delete<RendezVous>(`${this.base}/rendez-vous/${id}`); }

  ordonnances(patientId: string): Observable<Ordonnance[]> {
    return this.http.get<Ordonnance[]>(`${this.base}/ordonnances`, { params: { patientId } });
  }
  createOrdonnance(body: { patientId: string; medecin: string; remarques?: string; lignes: LigneOrdonnance[] }): Observable<Ordonnance> {
    return this.http.post<Ordonnance>(`${this.base}/ordonnances`, body);
  }

  // ---- Gestion des créneaux (Médecin) ----
  allCreneaux(specialite?: string): Observable<Creneau[]> {
    let params = new HttpParams();
    if (specialite) params = params.set('specialite', specialite);
    return this.http.get<Creneau[]>(`${this.base}/creneaux`, { params });
  }
  createCreneau(body: { medecin: string; specialite: string; dateHeure: string; dureeMinutes: number }): Observable<Creneau> {
    return this.http.post<Creneau>(`${this.base}/creneaux`, body);
  }
  toggleCreneau(id: number): Observable<Creneau> {
    return this.http.patch<Creneau>(`${this.base}/creneaux/${id}/toggle`, {});
  }
  deleteCreneau(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/creneaux/${id}`);
  }

  // ---- Téléconsultation dédiée via teleconsultation-service (8089) ----
  private tcBase = `${API_URL}/api/teleconsult/rooms`;

  messages(rdvId: number): Observable<ConsultationMessage[]> {
    return this.http.get<ConsultationMessage[]>(`${this.tcBase}/${rdvId}/messages`);
  }
  sendMessage(rdvId: number, body: { senderName: string; senderRole: string; content: string }): Observable<ConsultationMessage> {
    return this.http.post<ConsultationMessage>(`${this.tcBase}/${rdvId}/messages`, body);
  }
  sendSignal(rdvId: number, body: { peerId: string; senderName: string; senderRole: string; type: string; data?: unknown }): Observable<unknown> {
    return this.http.post(`${this.tcBase}/${rdvId}/signal`, body);
  }
  messageStreamUrl(rdvId: number): string {
    return `${this.tcBase}/${rdvId}/stream`;
  }
  startVisioSession(rdvId: number, patientId?: string, startedBy?: string): Observable<unknown> {
    return this.http.post(`${this.tcBase}/${rdvId}/sessions/start`, { patientId, startedBy });
  }
  endVisioSession(rdvId: number): Observable<unknown> {
    return this.http.post(`${this.tcBase}/${rdvId}/sessions/end`, {});
  }

  // ---- Carnet de constantes personnelles ----
  personalVitals(patientId: string): Observable<PersonalVital[]> {
    return this.http.get<PersonalVital[]>(`${this.base}/patients/${patientId}/vitals`);
  }
  addPersonalVital(patientId: string, body: Partial<PersonalVital>): Observable<PersonalVital> {
    return this.http.post<PersonalVital>(`${this.base}/patients/${patientId}/vitals`, body);
  }
  deletePersonalVital(patientId: string, vitalId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/patients/${patientId}/vitals/${vitalId}`);
  }

  // ---- Rappels 24h RDV ----
  reminders(patientId?: string): Observable<any[]> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    return this.http.get<any[]>(`${this.base}/rendez-vous/reminders`, { params });
  }
}
