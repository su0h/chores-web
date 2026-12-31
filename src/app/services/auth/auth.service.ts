import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthConfig,
  AuthTokenResponse,
  AuthUser,
  ChangePasswordRequest,
  LoginRequest
} from '../../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiBase = `${environment.API_BASE_URL}/api/v1.0/auth`;

  // Access JWT is kept strictly in memory (never localStorage or sessionStorage).
  private readonly accessTokenSignal = signal<string | null>(null);
  private readonly userSignal = signal<AuthUser | null>(null);
  private readonly authConfigSignal = signal<AuthConfig>({
    localEnabled: true,
    pocketIdEnabled: false
  });
  private readonly initializedSignal = signal<boolean>(false);

  private initPromise: Promise<void> | null = null;
  private refreshInFlight$: Observable<boolean> | null = null;

  public readonly user = this.userSignal.asReadonly();
  public readonly authConfig = this.authConfigSignal.asReadonly();
  public readonly initialized = this.initializedSignal.asReadonly();
  public readonly isAuthenticated = computed(
    () => this.accessTokenSignal() !== null && this.userSignal() !== null
  );

  public get accessToken(): string | null {
    return this.accessTokenSignal();
  }

  public get authBaseUrl(): string {
    return this.apiBase;
  }

  public get apiBaseUrl(): string {
    return environment.API_BASE_URL;
  }

  public initialize(): Promise<void> {
    if (this.initializedSignal()) {
      return Promise.resolve();
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        const config = await firstValueFrom(
          this.http.get<AuthConfig>(`${this.apiBase}/config`).pipe(
            catchError(() =>
              of<AuthConfig>({ localEnabled: true, pocketIdEnabled: false })
            )
          )
        );
        this.authConfigSignal.set(config);
      } finally {
        // Attempt a single silent session restore using the HttpOnly refresh cookie.
        await firstValueFrom(this.refresh());
        this.initializedSignal.set(true);
      }
    })();

    return this.initPromise;
  }

  public loadConfig(): Observable<AuthConfig> {
    return this.http.get<AuthConfig>(`${this.apiBase}/config`).pipe(
      tap(config => this.authConfigSignal.set(config)),
      catchError(() => of(this.authConfigSignal()))
    );
  }

  public login(request: LoginRequest): Observable<AuthTokenResponse> {
    return this.http
      .post<AuthTokenResponse>(`${this.apiBase}/login`, request, {
        withCredentials: true
      })
      .pipe(
        tap(response => {
          this.setSession(response);
          this.initializedSignal.set(true);
        })
      );
  }

  public loginWithPocketId(): void {
    window.location.assign(`${this.apiBase}/oidc/pocket-id/login`);
  }

  public refresh(): Observable<boolean> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<AuthTokenResponse>(
        `${this.apiBase}/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'X-Requested-With': 'chores-web' }
        }
      )
      .pipe(
        tap(response => {
          this.setSession(response);
          this.initializedSignal.set(true);
        }),
        map(() => true),
        catchError(() => {
          this.clearSession();
          return of(false);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1)
      );

    return this.refreshInFlight$;
  }

  public changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http
      .post<void>(`${this.apiBase}/change-password`, request, {
        withCredentials: true,
        headers: { 'X-Requested-With': 'chores-web' }
      })
      .pipe(
        tap(() => {
          this.clearSession();
        })
      );
  }

  public logout(): Observable<void> {
    return this.http
      .post<void>(
        `${this.apiBase}/logout`,
        {},
        {
          withCredentials: true,
          headers: { 'X-Requested-With': 'chores-web' }
        }
      )
      .pipe(
        catchError((err: HttpErrorResponse) => {
          // Clear client session even if server cookie was already invalid.
          void err;
          return of(undefined);
        }),
        tap(() => {
          this.clearSession();
          void this.router.navigate(['/login']);
        })
      );
  }

  public forceSignOut(): void {
    this.clearSession();
    void this.router.navigate(['/login']);
  }

  private setSession(response: AuthTokenResponse): void {
    this.accessTokenSignal.set(response.accessToken);
    this.userSignal.set(response.user);
  }

  private clearSession(): void {
    this.accessTokenSignal.set(null);
    this.userSignal.set(null);
  }
}
