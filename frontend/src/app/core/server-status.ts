import { computed, Injectable, signal } from '@angular/core';

/** How long a request may take before the visitor is told that the server is waking up. */
export const SLOW_REQUEST_MS = 3_000;

/** Knows whether the app is waiting for the free backend, which sleeps when nobody visits. */
@Injectable({ providedIn: 'root' })
export class ServerStatus {
  private readonly slowRequests = signal(0);

  readonly wakingUp = computed(() => this.slowRequests() > 0);

  /** Call when a request starts; call the returned function once when it ends. */
  trackRequest(): () => void {
    let slow = false;
    const timer = setTimeout(() => {
      slow = true;
      this.slowRequests.update((count) => count + 1);
    }, SLOW_REQUEST_MS);

    return () => {
      clearTimeout(timer);
      if (slow) {
        this.slowRequests.update((count) => count - 1);
      }
    };
  }
}
