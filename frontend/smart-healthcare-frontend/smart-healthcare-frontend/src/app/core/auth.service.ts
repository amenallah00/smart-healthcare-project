import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from './config';

export interface AuthUser {
  username: string;
  role: 'ROLE_DOCTOR' | 'ROLE_PATIENT' | 'ROLE_ADMIN';
  fullName: string;
  patientId?: string;
  token: string;
}

export interface DemoUser {
  username: string;
  role: string;
  fullName: string;
  patientId?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'shc_auth_user';
  readonly currentUser = signal<AuthUser | null>(this.loadStoredUser());

  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isDoctor = computed(() => this.currentUser()?.role === 'ROLE_DOCTOR');
  readonly isPatient = computed(() => this.currentUser()?.role === 'ROLE_PATIENT');
  readonly isAdmin = computed(() => this.currentUser()?.role === 'ROLE_ADMIN');
  readonly currentRole = computed(() => this.currentUser()?.role ?? null);
  readonly currentPatientId = computed(() => this.currentUser()?.patientId ?? null);

  constructor(private http: HttpClient) {}

  private loadStoredUser(): AuthUser | null {
    try {
      const stored = localStorage.getItem(this.TOKEN_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  getDemoUsers(): Observable<DemoUser[]> {
    return this.http.get<DemoUser[]>(`${API_URL}/api/portal/auth/users`);
  }

  login(username: string, password: string): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${API_URL}/api/portal/auth/login`, { username, password }).pipe(
      tap((user) => {
        this.currentUser.set(user);
        localStorage.setItem(this.TOKEN_KEY, JSON.stringify(user));
      })
    );
  }

  register(user: { email: string; password: string; fullName: string; role: string; patientId?: string }): Observable<any> {
    return this.http.post(`${API_URL}/api/portal/auth/register`, user);
  }

  logout(): void {
    this.currentUser.set(null);
    localStorage.removeItem(this.TOKEN_KEY);
  }

  getToken(): string | null {
    return this.currentUser()?.token ?? null;
  }
}
