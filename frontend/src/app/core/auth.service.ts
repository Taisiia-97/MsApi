import { HttpClient } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { Credentials } from './models';

const TOKEN_KEY = 'msapi.token';
const TICK_MS = 30_000;

interface JwtPayload {
  sub?: string;
  exp?: number;
}

/** Reads the payload of a JWT without verifying it (the backend verifies every request). */
export function decodeJwt(token: string): JwtPayload | null {
  const part = token.split('.')[1];
  if (!part) {
    return null;
  }
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly token = signal<string | null>(this.readStoredToken());
  private readonly now = signal(Date.now());

  private readonly payload = computed(() => {
    const token = this.token();
    return token ? decodeJwt(token) : null;
  });

  /** Login (email) of the signed-in user, taken from the token's subject. */
  readonly login = computed(() => this.payload()?.sub ?? null);

  /** Expiry time of the session in milliseconds, or null without a valid token. */
  readonly expiresAt = computed(() => {
    const exp = this.payload()?.exp;
    return exp ? exp * 1000 : null;
  });

  readonly isLoggedIn = computed(() => {
    const expiresAt = this.expiresAt();
    return expiresAt !== null && expiresAt > this.now();
  });

  /** Whole minutes left in the session, rounded up, never below 0. */
  readonly minutesLeft = computed(() => {
    const expiresAt = this.expiresAt();
    if (expiresAt === null) {
      return 0;
    }
    return Math.max(0, Math.ceil((expiresAt - this.now()) / 60_000));
  });

  constructor() {
    // Keeps "N min left" current and signs the user out when the token expires.
    const timer = setInterval(() => {
      this.now.set(Date.now());
      if (this.token() && !this.isLoggedIn()) {
        this.logout();
      }
    }, TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  getToken(): string | null {
    return this.isLoggedIn() ? this.token() : null;
  }

  signIn(credentials: Credentials): Observable<{ token: string }> {
    return this.http.post<{ token: string }>('/api/login', credentials).pipe(
      tap(({ token }) => {
        localStorage.setItem(TOKEN_KEY, token);
        this.now.set(Date.now());
        this.token.set(token);
      }),
    );
  }

  register(credentials: Credentials): Observable<void> {
    return this.http.post<void>('/api/register', credentials);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set(null);
    void this.router.navigate(['/sign-in']);
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }
}
