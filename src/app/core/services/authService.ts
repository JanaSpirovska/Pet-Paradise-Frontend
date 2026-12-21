import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Species } from '../models/pet-paradise.models';

export type UserRole = 'ADOPTER' | 'STAFF';

export interface AuthSession {
  token: string;
  customerId: number;
  name: string;
  role: UserRole;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  hasYard: boolean;
  activityLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  hasKids: boolean;
  preferredSpecies: Species;
}

const STORAGE_KEY = 'pet_paradise_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);

  private readonly sessionState = signal<AuthSession | null>(this.loadStoredSession());
  readonly globalError = signal<string | null>(null);

  readonly session = this.sessionState.asReadonly();
  readonly token = computed(() => this.sessionState()?.token ?? null);
  readonly role = computed(() => this.sessionState()?.role ?? null);
  readonly customerId = computed(() => this.sessionState()?.customerId ?? null);
  readonly userName = computed(() => this.sessionState()?.name ?? '');
  readonly isLoggedIn = computed(() => this.sessionState() !== null);
  readonly isStaff = computed(() => this.sessionState()?.role === 'STAFF');

  login(email: string, password: string): Observable<AuthSession> {
    this.globalError.set(null);
    return this.http
      .post<AuthSession>(`${environment.apiUrl}/api/auth/login`, { email, password })
      .pipe(tap((session) => this.saveSession(session)));
  }

  register(payload: RegisterRequest): Observable<AuthSession> {
    this.globalError.set(null);
    return this.http
      .post<AuthSession>(`${environment.apiUrl}/api/auth/register`, payload)
      .pipe(tap((session) => this.saveSession(session)));
  }

  logout(reason?: string): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessionState.set(null);
    this.globalError.set(reason ?? null);
  }

  setGlobalError(message: string | null): void {
    this.globalError.set(message);
  }

  private saveSession(session: AuthSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.sessionState.set(session);
  }

  private loadStoredSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  }
}