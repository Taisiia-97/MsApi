import { Component, inject } from '@angular/core';
import { ServerStatus } from '../core/server-status';

/** Asks the visitor to wait while the free backend wakes up. */
@Component({
  selector: 'app-waking-banner',
  template: `
    <div role="status">
      @if (wakingUp()) {
        <div class="banner">
          <span class="spinner" aria-hidden="true"></span>
          <p>
            <strong>The server is waking up, please wait.</strong>
            It sleeps when nobody visits, so the first load can take a few minutes. Keep this page
            open.
          </p>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 10;
      display: block;
    }
    .banner {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 12px 24px;
      font-size: 15px;
      color: #5c3d00;
      background: #fff3d6;
      border-bottom: 1px solid #f0d48a;
    }
    p {
      margin: 0;
    }
    .spinner {
      flex: none;
      width: 20px;
      height: 20px;
      border: 3px solid #f0d48a;
      border-top-color: #8a5a00;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .spinner {
        animation: none;
      }
    }
  `,
})
export class WakingBanner {
  protected readonly wakingUp = inject(ServerStatus).wakingUp;
}
