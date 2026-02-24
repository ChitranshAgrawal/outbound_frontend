import { Injectable, inject, signal, computed, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, throwError, catchError } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

// ── DTOs mirroring the backend ─────────────────────────────────────────────

export interface UserProfile {
  id:          number;
  username:    string;
  email:       string;
  firstName:   string;
  lastName:    string;
  phoneNumber: string;
  role:        'USER' | 'ADMIN';
}

export interface AuthResponse {
  accessToken:      string;
  tokenType:        string;
  expiresInSeconds: number;
  user:             UserProfile;
}

export interface LoginRequest {
  usernameOrEmail: string;
  password:        string;
}

export interface SignupRequest {
  username:    string;
  email:       string;
  password:    string;
  firstName:   string;
  lastName:    string;
  phoneNumber: string;
}

// ── Stored in localStorage ─────────────────────────────────────────────────

const TOKEN_KEY   = 'wh_access_token';
const USER_KEY    = 'wh_user';

// ── Service ────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class AuthService {

  private http   = inject(HttpClient);
  private router = inject(Router);
  private ngZone = inject(NgZone);

  private readonly BASE = environment.apiAuthUrl;

  // ── Reactive state ─────────────────────────────────────────────────────
  private _token       = signal<string | null>(this.readToken());
  private _currentUser = signal<UserProfile | null>(this.readUser());

  /** Read-only signals for consumers */
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn  = computed(() => !!this._token() && !!this._currentUser());

  /** Derived convenience values */
  readonly userInitial  = computed(() => {
    const u = this._currentUser();
    return u ? u.firstName.charAt(0).toUpperCase() : '?';
  });
  readonly userFullName = computed(() => {
    const u = this._currentUser();
    return u ? `${u.firstName} ${u.lastName}` : '';
  });
  readonly userFirstName = computed(() => this._currentUser()?.firstName ?? '');

  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // On app start: if a token already exists in localStorage,
    // check whether it has expired and schedule auto-logout if still valid.
    const token = this._token();
    if (token) {
      const msLeft = this.msUntilExpiry(token);
      if (msLeft <= 0) {
        // Token already expired while the tab was closed — clear immediately
        this.clear();
      } else {
        this.scheduleAutoLogout(msLeft);
      }
    }
  }

  // ── Token accessors ────────────────────────────────────────────────────
  getToken(): string | null { return this._token(); }

  // ── API calls ──────────────────────────────────────────────────────────

  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http.post<{ data: AuthResponse }>(`${this.BASE}/login`, req).pipe(
      map(res => res.data),
      tap(auth  => this.persist(auth)),
      catchError(err => throwError(() => this.parseError(err)))
    );
  }

  signup(req: SignupRequest): Observable<AuthResponse> {
    return this.http.post<{ data: AuthResponse }>(`${this.BASE}/signup`, req).pipe(
      map(res => res.data),
      tap(auth  => this.persist(auth)),
      catchError(err => throwError(() => this.parseError(err)))
    );
  }

  logout(reason: 'logout' | 'session_expired' = 'logout'): void {
    this.clearExpiryTimer();
    // Fire-and-forget — backend revokes the token
    if (this._token()) {
      this.http.post(`${this.BASE}/logout`, {}).subscribe({ error: () => {} });
    }

    this.clear();

    if (reason === 'session_expired') {
      this.router.navigate(['/login'], { queryParams: { reason: 'session_expired' } });
    } else {
      this.router.navigate(['/login']);
    }
  }

  /**
   * Fetches /me to refresh the stored user profile.
   * Called on app init to verify token is still valid.
   */
  refreshMe(): Observable<UserProfile> {
    return this.http.get<{ data: UserProfile }>(`${this.BASE}/me`).pipe(
      map(res => res.data),
      tap(user => {
        this._currentUser.set(user);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      }),
      catchError(err => {
        this.clear();
        return throwError(() => err);
      })
    );
  }

  // ── Token expiry ─────────────────────────────────────────────────────────

  private scheduleAutoLogout(msUntilExpiry: number): void {
    this.clearExpiryTimer();

    this.ngZone.runOutsideAngular(() => {
      this.expiryTimer = setTimeout(() => {
        // Re-enter Angular zone so navigation + signal updates are detected
        this.ngZone.run(() => this.logout('session_expired'));
      }, msUntilExpiry);
    });
  }

  private clearExpiryTimer(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  private msUntilExpiry(token: string): number {
    try {
      const payloadB64 = token.split('.')[1];
      if (!payloadB64) return 0;
      const payload = JSON.parse(atob(payloadB64));
      const expMs   = (payload.exp ?? 0) * 1000;         // JWT exp is in seconds
      return Math.max(0, expMs - Date.now());
    } catch {
      return 0;
    }
  }

  // ── Internals ──────────────────────────────────────────────────────────

  private persist(auth: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, auth.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
    this._token.set(auth.accessToken);
    this._currentUser.set(auth.user);

    const msLeft = this.msUntilExpiry(auth.accessToken);
    if (msLeft > 0) {
      this.scheduleAutoLogout(msLeft);
    }
  }

  private clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this._token.set(null);
    this._currentUser.set(null);
  }

  private readToken(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  private readUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  parseError(err: any): string {
    if (err?.status === 0)   return 'Cannot reach the server. Check your connection.';
    if (err?.status === 401) return err?.error?.message ?? 'Invalid credentials.';
    if (err?.status === 403) return err?.error?.message ?? 'Your account is disabled or locked.';
    if (err?.status === 409) return err?.error?.message ?? 'Username or email already in use.';
    if (err?.status === 400) {
      // Bean Validation errors
      const violations = err?.error?.errors ?? err?.error?.message;
      if (typeof violations === 'string') return violations;
      if (Array.isArray(violations))      return violations.join(' ');
    }
    return err?.error?.message ?? err?.message ?? 'An unexpected error occurred.';
  }
}




