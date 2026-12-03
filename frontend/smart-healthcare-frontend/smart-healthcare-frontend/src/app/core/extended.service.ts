import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from './config';

export interface TriageAssessment {
  id: number;
  patientId: string;
  heartRate?: number;
  spo2?: number;
  temperature?: number;
  systolic?: number;
  fallDetected?: boolean;
  alertType?: string;
  news2Score: number;
  triageLevel: 'VERT_STANDARD' | 'JAUNE_SURVEILLANCE' | 'ORANGE_URGENT' | 'ROUGE_CRITIQUE' | string;
  recommendedService: string;
  clinicalGuidance: string;
  assessedAt: string;
}

export interface PersistedNotification {
  id: number;
  externalId: string;
  channel: string;
  recipient: string;
  subject: string;
  content: string;
  patientId?: string;
  severity: string;
  category?: string;
  status: string;
  readFlag: boolean;
  timestamp: string;
}

/** Connecteur vers les nouveaux microservices : clinical-triage-service (8090) & notification-service (8088). */
@Injectable({ providedIn: 'root' })
export class ExtendedServices {
  private http = inject(HttpClient);

  // ---- Clinical Triage NEWS2 (/api/triage/**) ----
  evaluateTriage(body: {
    patientId: string;
    heartRate?: number;
    spo2?: number;
    temperature?: number;
    systolic?: number;
    fallDetected?: boolean;
    alertType?: string;
  }): Observable<TriageAssessment> {
    return this.http.post<TriageAssessment>(`${API_URL}/api/triage/evaluate`, body);
  }

  patientTriages(patientId: string): Observable<TriageAssessment[]> {
    return this.http.get<TriageAssessment[]>(`${API_URL}/api/triage/patient/${patientId}`);
  }

  recentTriages(): Observable<TriageAssessment[]> {
    return this.http.get<TriageAssessment[]>(`${API_URL}/api/triage/recent`);
  }

  // ---- Persisted Notifications (/api/notifications/**) ----
  notifications(patientId?: string): Observable<PersistedNotification[]> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    return this.http.get<PersistedNotification[]>(`${API_URL}/api/notifications`, { params });
  }

  markNotificationRead(id: string | number): Observable<PersistedNotification> {
    return this.http.patch<PersistedNotification>(`${API_URL}/api/notifications/${id}/read`, {});
  }

  markAllNotificationsRead(patientId?: string): Observable<unknown> {
    let params = new HttpParams();
    if (patientId) params = params.set('patientId', patientId);
    return this.http.post(`${API_URL}/api/notifications/read-all`, {}, { params });
  }
}
