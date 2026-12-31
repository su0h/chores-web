import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth/auth.service';

const EXCLUDED_AUTH_PATHS = [
  '/api/v1.0/auth/login',
  '/api/v1.0/auth/refresh',
  '/api/v1.0/auth/logout',
  '/api/v1.0/auth/config',
  '/api/v1.0/auth/oidc/',
  '/api/v1.0/task-assignments/acknowledge/'
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const apiBase = authService.apiBaseUrl;

  const apiPrefix = `${apiBase}/api/`;
  const isApiRequest = req.url.startsWith(apiPrefix);
  const isExcludedAuthRequest = EXCLUDED_AUTH_PATHS.some(path =>
    req.url.startsWith(`${apiBase}${path}`)
  );

  if (!isApiRequest || isExcludedAuthRequest) {
    return next(req);
  }

  const token = authService.accessToken;
  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {
        return authService.refresh().pipe(
          switchMap(refreshed => {
            if (!refreshed || !authService.accessToken) {
              authService.forceSignOut();
              return throwError(() => error);
            }
            const retriedReq = req.clone({
              setHeaders: {
                Authorization: `Bearer ${authService.accessToken}`
              }
            });
            return next(retriedReq);
          })
        );
      }
      return throwError(() => error);
    })
  );
};
