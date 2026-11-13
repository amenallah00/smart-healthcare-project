import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { API_URL } from './config';
import { Comparaison, DroitsCnam, FeuilleSoins, Garantie, Historique, SoapExchange } from './models';

const NS = 'http://smarthealthcare.tn/insurance';

/** Service 1 - SOAP via la gateway : POST /api/insurance/ws (enveloppe SOAP 1.1 construite ici). */
@Injectable({ providedIn: 'root' })
export class InsuranceService {
  private http = inject(HttpClient);
  private url = `${API_URL}/api/insurance/ws`;

  verifierDroits(patientId: string, codeActe: string): Observable<SoapExchange<DroitsCnam>> {
    const body = `<ins:verifierDroitsCNAMRequest><ins:patientId>${esc(patientId)}</ins:patientId><ins:codeActe>${esc(codeActe)}</ins:codeActe></ins:verifierDroitsCNAMRequest>`;
    return this.call(body, (d) => ({
      patientId: t(d, 'patientId'), nomComplet: t(d, 'nomComplet'), matriculeCnam: t(d, 'matriculeCnam'),
      codeVignette: t(d, 'codeVignette'), droitsOuverts: t(d, 'droitsOuverts') === 'true', statutDroits: t(d, 'statutDroits'),
      dateFinDroits: t(d, 'dateFinDroits'), codeActe: t(d, 'codeActe'), libelleActe: t(d, 'libelleActe'),
      tarifConventionne: t(d, 'tarifConventionne'), tauxRemboursement: +t(d, 'tauxRemboursement'),
      montantRembourse: t(d, 'montantRembourse'), resteACharge: t(d, 'resteACharge'), message: t(d, 'message'),
    }));
  }

  emettreFeuille(patientId: string, codeActe: string, praticien: string): Observable<SoapExchange<FeuilleSoins>> {
    const body = `<ins:emettreFeuilleDeSoinsRequest><ins:patientId>${esc(patientId)}</ins:patientId><ins:codeActe>${esc(codeActe)}</ins:codeActe><ins:praticien>${esc(praticien)}</ins:praticien><ins:quantite>1</ins:quantite></ins:emettreFeuilleDeSoinsRequest>`;
    return this.call(body, (d) => feuille(d.getElementsByTagNameNS('*', 'feuille')[0]));
  }

  historique(patientId: string): Observable<SoapExchange<Historique>> {
    const body = `<ins:consulterHistoriqueRequest><ins:patientId>${esc(patientId)}</ins:patientId></ins:consulterHistoriqueRequest>`;
    return this.call(body, (d) => ({
      patientId: t(d, 'patientId'), nomComplet: t(d, 'nomComplet'), totalRembourse: t(d, 'totalRembourse'),
      feuilles: Array.from(d.getElementsByTagNameNS('*', 'feuille')).map(feuille),
    }));
  }

  comparer(patientId: string, acte1: string, acte2: string): Observable<SoapExchange<Comparaison>> {
    const body = `<ins:comparerGarantiesRequest><ins:patientId>${esc(patientId)}</ins:patientId><ins:codeActe1>${esc(acte1)}</ins:codeActe1><ins:codeActe2>${esc(acte2)}</ins:codeActe2></ins:comparerGarantiesRequest>`;
    return this.call(body, (d) => ({
      patientId: t(d, 'patientId'),
      garantie1: garantie(d.getElementsByTagNameNS('*', 'garantie1')[0]),
      garantie2: garantie(d.getElementsByTagNameNS('*', 'garantie2')[0]),
      meilleureCouverture: t(d, 'meilleureCouverture'), differenceRemboursement: t(d, 'differenceRemboursement'),
      commentaire: t(d, 'commentaire'),
    }));
  }

  // ------------------------------------------------------------------
  private call<T>(bodyXml: string, parse: (d: Document) => T): Observable<SoapExchange<T>> {
    const envelope =
      `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ins="${NS}">` +
      `<soapenv:Header/><soapenv:Body>${bodyXml}</soapenv:Body></soapenv:Envelope>`;
    return this.http.post(this.url, envelope, { headers: { 'Content-Type': 'text/xml' }, responseType: 'text' }).pipe(
      map((xml) => ({
        result: parse(new DOMParser().parseFromString(xml, 'text/xml')),
        requestXml: envelope,
        responseXml: xml,
      })),
      catchError((e: HttpErrorResponse) => {
        const fault = /<faultstring[^>]*>([\s\S]*?)<\/faultstring>/.exec(typeof e.error === 'string' ? e.error : '');
        return throwError(() => new Error(fault ? `SOAP Fault : ${fault[1]}` : `Erreur reseau (${e.status})`));
      }),
    );
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texte du premier element portant ce nom local (quel que soit le namespace). */
function t(scope: Document | Element, name: string): string {
  return scope.getElementsByTagNameNS('*', name)[0]?.textContent ?? '';
}

function feuille(e: Element): FeuilleSoins {
  return {
    numero: t(e, 'numero'), patientId: t(e, 'patientId'), codeActe: t(e, 'codeActe'), libelleActe: t(e, 'libelleActe'),
    praticien: t(e, 'praticien'), dateSoins: t(e, 'dateSoins'), quantite: +t(e, 'quantite'),
    montantTotal: t(e, 'montantTotal'), tauxApplique: +t(e, 'tauxApplique'), montantRembourse: t(e, 'montantRembourse'),
    resteACharge: t(e, 'resteACharge'), signature: t(e, 'signature'), statut: t(e, 'statut'),
  };
}

function garantie(e: Element): Garantie {
  return {
    codeActe: t(e, 'codeActe'), libelleActe: t(e, 'libelleActe'), tarifConventionne: t(e, 'tarifConventionne'),
    tauxRemboursement: +t(e, 'tauxRemboursement'), montantRembourse: t(e, 'montantRembourse'), resteACharge: t(e, 'resteACharge'),
  };
}
