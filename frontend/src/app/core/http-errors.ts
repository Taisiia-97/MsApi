import { HttpErrorResponse } from '@angular/common/http';
import { ErrorMessage, FieldError } from './models';

/** Turns the backend's validation list [{ field, message }] into { field: message }. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof HttpErrorResponse && Array.isArray(error.error)) {
    return Object.fromEntries((error.error as FieldError[]).map((e) => [e.field, e.message]));
  }
  return {};
}

/** The backend's { message } body, if there is one. */
export function errorMessage(error: unknown): string | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    return (error.error as Partial<ErrorMessage>).message ?? null;
  }
  return null;
}

/** True when the backend could not be reached at all (proxy error or server down). */
export function isServerUnreachable(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 502);
}
