import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const PROTECTED_PATHS = ['/api/items', '/api/wishlists'];

/** Sends the JWT with item and wishlist requests and signs the user out when the backend rejects it. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!PROTECTED_PATHS.some((path) => req.url.startsWith(path))) {
    return next(req);
  }
  const auth = inject(AuthService);
  const token = auth.getToken();
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.logout();
      }
      return throwError(() => error);
    }),
  );
};
