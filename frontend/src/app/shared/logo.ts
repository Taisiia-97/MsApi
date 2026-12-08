import { Component, input } from '@angular/core';

/** The GiftNest mark (a gift resting in a nest) with the name, for light or dark backgrounds. */
@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [class.on-dark]="onDark()">
      <svg class="mark" viewBox="0 0 40 40" aria-hidden="true">
        <path class="bow" d="M20 13c-2.2-4.6-7.4-4.2-6.4-.6.5 1.6 3.4 1 6.4.6Z" />
        <path class="bow" d="M20 13c2.2-4.6 7.4-4.2 6.4-.6-.5 1.6-3.4 1-6.4.6Z" />
        <rect class="box" x="10" y="13" width="20" height="5" rx="1.5" />
        <path class="box" d="M12 18v8.5h16V18" />
        <path class="ribbon" d="M20 13v13.5" />
        <path class="nest" d="M5 24.5c3 7.5 9 10.5 15 10.5s12-3 15-10.5" />
        <path class="nest thin" d="M8.5 30.5c3.5 2 7.5 3 11.5 3s8-1 11.5-3" />
      </svg>
      <span class="name">Gift<span class="accent">Nest</span></span>
    </span>
  `,
  styles: `
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--text);
      --mark-accent: var(--primary);
    }
    .mark {
      width: 38px;
      height: 38px;
      flex: none;
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .box,
    .ribbon {
      stroke: currentColor;
      stroke-width: 2.2;
    }
    .bow {
      stroke: var(--mark-accent);
      stroke-width: 2;
    }
    .nest {
      stroke: var(--mark-accent);
      stroke-width: 2.6;
    }
    .nest.thin {
      stroke-width: 1.6;
      opacity: 0.7;
    }
    .name {
      font-family: var(--font-heading);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .accent {
      color: var(--mark-accent);
    }
    .on-dark {
      color: #fff;
      --mark-accent: #8b9cf0;
    }
  `,
})
export class Logo {
  readonly onDark = input(false);
}
