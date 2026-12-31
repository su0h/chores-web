import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from '../services/auth/auth.service';
import { signal } from '@angular/core';

describe('authGuard & guestGuard', () => {
  it('authGuard allows authenticated users and redirects unauthenticated users to /login', async () => {
    const authed = signal(true);
    const authMock = {
      initialize: jasmine.createSpy('initialize').and.resolveTo(),
      isAuthenticated: authed.asReadonly()
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'admin', children: [] }
        ]),
        { provide: AuthService, useValue: authMock }
      ]
    });

    const router = TestBed.inject(Router);
    const allowed = await TestBed.runInInjectionContext(() =>
      authGuard({} as never, {} as never)
    );
    expect(allowed).toBeTrue();

    authed.set(false);
    const redirected = await TestBed.runInInjectionContext(() =>
      authGuard({} as never, {} as never)
    );
    expect(redirected instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(redirected as UrlTree)).toBe('/login');
  });

  it('guestGuard allows unauthenticated users and redirects authenticated users to /admin', async () => {
    const authed = signal(false);
    const authMock = {
      initialize: jasmine.createSpy('initialize').and.resolveTo(),
      isAuthenticated: authed.asReadonly()
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'admin', children: [] }
        ]),
        { provide: AuthService, useValue: authMock }
      ]
    });

    const router = TestBed.inject(Router);
    const allowed = await TestBed.runInInjectionContext(() =>
      guestGuard({} as never, {} as never)
    );
    expect(allowed).toBeTrue();

    authed.set(true);
    const redirected = await TestBed.runInInjectionContext(() =>
      guestGuard({} as never, {} as never)
    );
    expect(redirected instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(redirected as UrlTree)).toBe('/admin');
  });
});
