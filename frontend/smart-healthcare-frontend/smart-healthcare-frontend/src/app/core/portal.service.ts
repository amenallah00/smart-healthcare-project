import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './config';
import { Creneau, Ordonnance, Patient, RendezVous } from './models';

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

  rendezVous(patientId: string): Observable<RendezVous[]> {
    return this.http.get<RendezVous[]>(`${this.base}/rendez-vous`, { params: { patientId } });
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
}
