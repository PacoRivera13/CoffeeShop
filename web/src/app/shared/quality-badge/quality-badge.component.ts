import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Small mark of Roastery's own quality promise (not a certification seal). */
@Component({
  selector: 'app-quality-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  host: { 'data-testid': 'quality-badge' },
  template: `
    <mat-icon aria-hidden="true" data-testid="quality-badge-icon">verified</mat-icon>
    <span>Roastery Quality Promise</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px 2px 4px;
      border-radius: 999px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
      font: var(--mat-sys-label-medium);
    }
    mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
  `,
})
export class QualityBadgeComponent {}
