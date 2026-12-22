import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../services/authService';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.token();
  const isOwnApi = req.url.startsWith(environment.apiUrl);

  const authReq = token && isOwnApi
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && isOwnApi && !req.url.includes('/api/auth/')) {
        authService.logout('Your session expired. Please sign in again.');
        router.navigate(['/login']);
      } else if (error.status === 403 && isOwnApi) {
        authService.setGlobalError('Access denied: you do not have permission for this action.');
      }
      return throwError(() => error);
    })
  );
};