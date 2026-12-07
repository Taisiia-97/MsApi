import { Component, input } from '@angular/core';

/** The "M" mark with the "MS API" name, in a light (on dark) or dark (on light) variant. */
@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [class.on-dark]="onDark()">
      <svg class="mark" viewBox="0 0 40 40" aria-hidden="true">
        <rect x="1.5" y="1.5" width="37" height="37" rx="9" />
        <path d="M12 27V13l8 9 8-9v14" />
      </svg>
      <span class="name">MS API</span>
    </span>
  `,
  styles: `
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      color: var(--text);
    }
    .mark {
      width: 38px;
      height: 38px;
      flex: none;
    }
    .mark rect {
      fill: none;
      stroke: var(--primary);
      stroke-width: 2.5;
    }
    .mark path {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.6;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .name {
      font-family: var(--font-heading);
      font-size: 22px;
      font-weight: 700;
    }
    .on-dark {
      color: #fff;
    }
    .on-dark .mark rect {
      stroke: #8b9cf0;
    }
  `,
})
export class Logo {
  readonly onDark = input(false);
}
