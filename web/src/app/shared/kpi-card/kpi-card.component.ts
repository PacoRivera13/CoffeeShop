import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type KpiState = 'loading' | 'ready' | 'error';

/** One key figure: icon + label + value. A skeleton while loading; "Not available" (icon + text) on error. */
@Component({
  selector: 'app-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  host: {
    role: 'group',
    '[attr.aria-label]': 'label()',
    '[attr.aria-busy]': "state() === 'loading'",
    '[attr.data-state]': 'state()',
  },
  template: `
    <p class="label">
      <mat-icon aria-hidden="true" data-testid="kpi-icon">{{ icon() }}</mat-icon>
      <span>{{ label() }}</span>
    </p>
    @switch (state()) {
      @case ('loading') {
        <span class="skeleton" data-testid="kpi-skeleton" aria-hidden="true"></span>
        <span class="cdk-visually-hidden">Loading.</span>
      }
      @case ('error') {
        <p class="unavailable" data-testid="kpi-unavailable">
          <mat-icon aria-hidden="true">cloud_off</mat-icon>
          <span>Not available</span>
        </p>
      }
      @default {
        <p class="value tabular-nums" data-testid="kpi-value">{{ value() }}</p>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      gap: 8px;
      min-width: 0;
      padding: 16px;
      border-radius: 16px;
      background: var(--mat-sys-surface-container-low);
      border: 1px solid var(--mat-sys-outline-variant);
      overflow-wrap: anywhere;
    }
    .label,
    .unavailable {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      font: var(--mat-sys-label-large);
      color: var(--mat-sys-on-surface-variant);
    }
    .value {
      margin: 0;
      font: var(--mat-sys-headline-medium);
      color: var(--mat-sys-on-surface);
    }
    .skeleton {
      display: block;
      width: 60%;
      height: 36px;
      border-radius: 8px;
      background: var(--mat-sys-surface-container-highest);
      animation: pulse 1.2s ease-in-out infinite;
    }
    @keyframes pulse {
      50% {
        opacity: 0.5;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .skeleton {
        animation: none;
      }
    }
  `,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly icon = input.required<string>();
  /** The formatted figure; shown only in the ready state. */
  readonly value = input<string>('');
  readonly state = input<KpiState>('ready');
}
