import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { priceStatusView } from '../admin-rules';

/**
 * A price's status as icon + text: "Current", "Scheduled for <date>" or "Superseded". The status comes from the
 * API, so the server clock (and a dev clock offset) decides it.
 */
@Component({
  selector: 'app-price-status-chip',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatIconModule],
  host: {
    'data-testid': 'status-chip',
    '[attr.data-status]': 'view().status',
    '[class]': "'chip ' + view().status.toLowerCase()",
  },
  template: `
    <mat-icon aria-hidden="true" data-testid="status-icon">{{ view().icon }}</mat-icon>
    @switch (view().status) {
      @case ('Current') {
        <span data-testid="current-chip">Current</span>
      }
      @case ('Scheduled') {
        <span>Scheduled for {{ effectiveFrom() | date: 'mediumDate' : 'UTC' }}</span>
      }
      @default {
        <span>{{ view().label }}</span>
      }
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      min-height: 32px;
      padding: 4px 12px 4px 8px;
      border-radius: 8px;
      font: var(--mat-sys-label-large);
      border: 1px solid var(--mat-sys-outline-variant);
      color: var(--mat-sys-on-surface-variant);
    }
    :host(.current) {
      border-color: transparent;
      background: var(--mat-sys-primary);
      color: var(--mat-sys-on-primary);
    }
    :host(.scheduled) {
      border: 1px dashed var(--mat-sys-outline);
      color: var(--mat-sys-on-surface);
    }
    mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
  `,
})
export class PriceStatusChipComponent {
  /** The API's status: Current, Scheduled or Superseded. */
  readonly status = input.required<string>();
  /** ISO date the price takes effect; shown for scheduled prices. */
  readonly effectiveFrom = input.required<string>();

  protected readonly view = computed(() => priceStatusView(this.status()));
}
