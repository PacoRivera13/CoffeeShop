import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { PriceHistoryResponse } from '../../../api/models/price-history-response';
import { PriceBadgeComponent } from '../../../shared/price-badge/price-badge.component';
import { sortByEffectiveFromDesc } from '../admin-rules';
import { PriceStatusChipComponent } from '../price-status-chip/price-status-chip.component';

/** Expanded screens: a SKU's price history, newest first, each row styled and labelled by its API status. */
@Component({
  selector: 'app-price-history-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatIconModule, MatTableModule, PriceBadgeComponent, PriceStatusChipComponent],
  template: `
    <table mat-table class="table" aria-label="Price history" data-testid="price-history-table" [dataSource]="rows()">
      <ng-container matColumnDef="effectiveFrom">
        <th mat-header-cell *matHeaderCellDef scope="col">Effective from (UTC)</th>
        <td mat-cell *matCellDef="let price" data-testid="price-effective-from">
          {{ price.effectiveFrom | date: 'medium' : 'UTC' }}
        </td>
      </ng-container>
      <ng-container matColumnDef="amount">
        <th mat-header-cell *matHeaderCellDef scope="col" class="numeric">Price</th>
        <td mat-cell *matCellDef="let price" class="numeric">
          <app-price-badge [amount]="+price.amount" [currency]="price.currency" [strong]="price.status === 'Current'" />
        </td>
      </ng-container>
      <ng-container matColumnDef="status">
        <th mat-header-cell *matHeaderCellDef scope="col">Status</th>
        <td mat-cell *matCellDef="let price">
          <app-price-status-chip [status]="price.status" [effectiveFrom]="price.effectiveFrom" />
        </td>
      </ng-container>
      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr
        mat-row
        *matRowDef="let row; columns: columns"
        data-testid="price-row"
        [attr.data-status]="row.status"
        [class]="'status-' + row.status.toLowerCase()"
      ></tr>
    </table>
  `,
  styles: `
    .table {
      width: 100%;
      background: transparent;
    }
    .numeric {
      text-align: end;
    }
    .status-current td,
    .status-superseded td {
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
export class PriceHistoryTableComponent {
  readonly history = input.required<readonly PriceHistoryResponse[]>();

  protected readonly rows = computed(() => sortByEffectiveFromDesc(this.history()));
  protected readonly columns = ['effectiveFrom', 'amount', 'status'];
}
