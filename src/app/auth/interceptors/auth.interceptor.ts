import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  const authService = inject(AuthService);

  const token = authService.getToken();

  // Skip adding token for public auth endpoints
  const isPublic = req.url.includes('/api/auth/login') || req.url.includes('/api/auth/signup');

  const cloned = token && !isPublic
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(cloned).pipe(
    catchError((err: HttpErrorResponse) => {
      // 401 means token is expired / revoked → clear session, go to login
      if (err.status === 401 && !isPublic) {
        authService.logout();
      }
      return throwError(() => err);
    })
  );
};




