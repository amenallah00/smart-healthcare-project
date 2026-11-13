import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API_URL } from './config';
import { DashPatient, Fiche, NiveauRisque, Statistiques } from './models';

export const LIST_QUERY = `query Patients($service: String, $pathologie: String, $risque: NiveauRisque) {
  patients(service: $service, pathologie: $pathologie, niveauRisque: $risque) {
    id nomComplet age service pathologie niveauRisque
    derniereConstante { mesureLe frequenceCardiaque spo2 }
    alertes(limit: 1, nonTraiteesSeulement: true) { id type gravite }
  }
}`;

export const DETAIL_QUERY = `query Fiche($id: ID!) {
  patient(id: $id) {
    id nomComplet age sexe service pathologie niveauRisque adresse telephone
    constantes(limit: 12) { mesureLe frequenceCardiaque spo2 temperature tensionSystolique tensionDiastolique }
    alertes(limit: 5) { id type gravite message creeLe traitee }
    traitements { medicament posologie }
    soins(limit: 5) { id date type description praticien }
    resumeSoins { total derniereDate parType { libelle nombre } }
  }
}`;

/** Service 3 - GraphQL via la gateway : POST /api/dashboard/graphql */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  private url = `${API_URL}/api/dashboard/graphql`;

  /** Reponse GraphQL brute (data + errors) : utilisee par l'explorateur. */
  raw(query: string, variables: Record<string, unknown> = {}): Observable<unknown> {
    return this.http.post<unknown>(this.url, { query, variables });
  }

  gql<T>(query: string, variables: Record<string, unknown> = {}): Observable<T> {
    return this.http
      .post<{ data: T; errors?: { message: string }[] }>(this.url, { query, variables })
      .pipe(map((r) => {
        if (r.errors?.length) throw new Error(r.errors[0].message);
        return r.data;
      }));
  }

  services() { return this.gql<{ services: string[] }>('{ services }').pipe(map((d) => d.services)); }

  patients(service: string, pathologie: string, risque: NiveauRisque | ''): Observable<DashPatient[]> {
    return this.gql<{ patients: DashPatient[] }>(LIST_QUERY, {
      service: service || null, pathologie: pathologie || null, risque: risque || null,
    }).pipe(map((d) => d.patients));
  }

  patient(id: string): Observable<DashPatient> {
    return this.gql<{ patient: DashPatient }>(DETAIL_QUERY, { id }).pipe(map((d) => d.patient));
  }

  statistiques(): Observable<Statistiques> {
    return this.gql<{ statistiques: Statistiques }>(
      '{ statistiques { totalPatients alertesNonTraitees parNiveauRisque { libelle nombre } parService { libelle nombre } } }',
    ).pipe(map((d) => d.statistiques));
  }

  fiches(limit = 5): Observable<Fiche[]> {
    return this.gql<{ fichesInterventions: Fiche[] }>(`query($n: Int) { fichesInterventions(limit: $n) {
      id alerteType gravite statut creeLe priseEnChargeCnam rendezVousId medecinAssigne ambulanceDispatchee ambulanceImmatriculation ambulanceEta recommandations
      patient { id nomComplet service niveauRisque } } }`, { n: limit }).pipe(map((d) => d.fichesInterventions));
  }
}
