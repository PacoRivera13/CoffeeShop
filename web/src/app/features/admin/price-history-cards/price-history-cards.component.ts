import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PriceHistoryResponse } from '../../../api/models/price-history-response';
import { PriceBadgeComponent } from '../../../shared/price-badge/price-badge.component';
import { sortByEffectiveFromDesc } from '../admin-rules';
import { PriceStatusChipComponent } from '../price-status-chip/price-status-chip.component';

/** Compact screens: the same price history as stacked cards. */
@Component({
  selector: 'app-price-history-cards',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatCardModule, MatIconModule, PriceBadgeComponent, PriceStatusChipComponent],
  template: `
    <ul class="list" aria-label="Price history" data-testid="price-history-cards">
      @for (price of rows(); track price.id) {
        <li>
          <mat-card
            appearance="outlined"
            data-testid="price-card"
            [attr.data-status]="price.status"
            [class]="'status-' + price.status.toLowerCase()"
          >
            <mat-card-content class="content">
              <div class="row">
                <app-price-badge [amount]="+price.amount" [currency]="price.currency" [strong]="price.status === 'Current'" />
                <app-price-status-chip [status]="price.status" [effectiveFrom]="price.effectiveFrom" />
              </div>
              <p class="meta" data-testid="price-effective-from">
                From {{ price.effectiveFrom | date: 'medium' : 'UTC' }} UTC
              </p>
            </mat-card-content>
          </mat-card>
        </li>
      }
    </ul>
  `,
  styles: `
    .list {
      display: grid;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .content {
      display: grid;
      gap: 4px;
    }
    .row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .meta {
      margin: 0;
      color: var(--mat-sys-on-surface-variant);
    }
    .status-current .meta {
      color: inherit;
    }
    /* Current: tonal container, a 4px accent on the leading edge and a bold amount. Scheduled: dashed outline.
       Superseded: muted text (on-surface-variant keeps 4.5:1 on the surface). Every status also has icon + text. */
    .status-current {
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
      box-shadow: inset 4px 0 0 var(--mat-sys-primary);
    }
    .status-scheduled {
      outline: 1px dashed var(--mat-sys-outline);
      outline-offset: -1px;
    }
    .status-superseded {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class PriceHistoryCardsComponent {
  readonly history = input.required<readonly PriceHistoryResponse[]>();

  protected readonly rows = computed(() => sortByEffectiveFromDesc(this.history()));
}
