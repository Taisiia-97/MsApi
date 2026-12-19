import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { WakingBanner } from './shared/waking-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, WakingBanner],
  template: `
    <app-waking-banner />
    <router-outlet />
  `,
})
export class App {
  constructor() {
    // Wakes the backend as soon as the app opens, while the visitor is still typing a password.
    inject(HttpClient)
      .get('/api/v3/api-docs', { responseType: 'text' })
      .subscribe({ error: () => undefined });
  }
}
