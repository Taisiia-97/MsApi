import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, retry, throwError, timer } from 'rxjs';
import { isServerUnreachable } from './http-errors';
import { ServerStatus } from './server-status';

export const RETRY_EVERY_MS = 5_000;
export const GIVE_UP_AFTER_MS = 300_000; // A real wake-up took 182 s (December 2026).

/** Reading data and signing in change nothing on the server, so sending them twice is harmless. */
function isSafeToRepeat(req: HttpRequest<unknown>): boolean {
  return req.method === 'GET' || req.url === '/api/login';
}

/**
 * Reports slow backend requests to ServerStatus (the "waking up" banner) and repeats safe ones
 * while the server cannot be reached, so the page continues by itself once it is awake.
 */
export const serverWakeInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api/')) {
    return next(req);
  }
  const requestEnded = inject(ServerStatus).trackRequest();
  const giveUpAt = Date.now() + GIVE_UP_AFTER_MS;

  return next(req).pipe(
    retry({
      delay: (error: unknown) =>
        isSafeToRepeat(req) && isServerUnreachable(error) && Date.now() < giveUpAt
          ? timer(RETRY_EVERY_MS)
          : throwError(() => error),
    }),
    finalize(requestEnded),
  );
};
