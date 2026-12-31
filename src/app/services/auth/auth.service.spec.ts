import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { authInterceptor } from '../../interceptors/auth.interceptor';
import { environment } from '../../../environments/environment';

describe('AuthService & authInterceptor', () => {
  let authService: AuthService;
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', children: [] },
          { path: 'admin', children: [] }
        ]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    authService = TestBed.inject(AuthService);
    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('stores access JWT only in memory on login', () => {
    spyOn(localStorage, 'setItem');
    spyOn(sessionStorage, 'setItem');

    authService.login({ username: 'admin', password: 'StrongPassword123!' }).subscribe();

    const req = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/auth/login`);
    expect(req.request.withCredentials).toBeTrue();
    req.flush({
      accessToken: 'jwt-abc',
      expiresIn: 900,
      user: { username: 'admin', authMethod: 'local', roles: ['ROLE_ADMIN'] }
    });

    expect(authService.accessToken).toBe('jwt-abc');
    expect(authService.isAuthenticated()).toBeTrue();
    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(sessionStorage.setItem).not.toHaveBeenCalled();
  });

  it('attaches Bearer token and retries once after refresh on 401', () => {
    authService.login({ username: 'admin', password: 'StrongPassword123!' }).subscribe();
    httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/auth/login`).flush({
      accessToken: 'expired-jwt',
      expiresIn: 900,
      user: { username: 'admin', authMethod: 'local', roles: ['ROLE_ADMIN'] }
    });

    let result: unknown;
    httpClient.get(`${environment.API_BASE_URL}/api/v1.0/admin/persons`).subscribe(res => {
      result = res;
    });

    const firstAttempt = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/admin/persons`);
    expect(firstAttempt.request.headers.get('Authorization')).toBe('Bearer expired-jwt');
    firstAttempt.flush({}, { status: 401, statusText: 'Unauthorized' });

    const refreshReq = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/auth/refresh`);
    expect(refreshReq.request.withCredentials).toBeTrue();
    expect(refreshReq.request.headers.get('X-Requested-With')).toBe('chores-web');
    refreshReq.flush({
      accessToken: 'fresh-jwt',
      expiresIn: 900,
      user: { username: 'admin', authMethod: 'local', roles: ['ROLE_ADMIN'] }
    });

    const retryAttempt = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/admin/persons`);
    expect(retryAttempt.request.headers.get('Authorization')).toBe('Bearer fresh-jwt');
    retryAttempt.flush([{ id: 1, name: 'Alice' }]);

    expect(result).toEqual([{ id: 1, name: 'Alice' }]);
  });

  it('clears session and navigates to /login on logout', () => {
    const navSpy = spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));

    authService.login({ username: 'admin', password: 'StrongPassword123!' }).subscribe();
    httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/auth/login`).flush({
      accessToken: 'jwt-abc',
      expiresIn: 900,
      user: { username: 'admin', authMethod: 'local', roles: ['ROLE_ADMIN'] }
    });

    authService.logout().subscribe();
    const logoutReq = httpMock.expectOne(`${environment.API_BASE_URL}/api/v1.0/auth/logout`);
    expect(logoutReq.request.withCredentials).toBeTrue();
    expect(logoutReq.request.headers.get('X-Requested-With')).toBe('chores-web');
    logoutReq.flush(null, { status: 204, statusText: 'No Content' });

    expect(authService.accessToken).toBeNull();
    expect(authService.isAuthenticated()).toBeFalse();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
