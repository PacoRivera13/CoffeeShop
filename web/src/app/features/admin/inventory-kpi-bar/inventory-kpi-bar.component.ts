import { formatNumber } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InventorySummaryResponse } from '../../../api/models/inventory-summary-response';
import { KpiCardComponent, KpiState } from '../../../shared/kpi-card/kpi-card.component';
import { formatGrams, formatKg, stockStatusView } from '../admin-rules';

interface KpiView {
  id: string;
  label: string;
  icon: string;
  value: string;
}

/**
 * Inventory key figures from GET /admin/inventory/summary: total stock in kg and the product count per stock status.
 * Out of stock appears only when some product has 0 g. Two columns on compact screens, four across on expanded ones.
 */
@Component({
  selector: 'app-inventory-kpi-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KpiCardComponent, MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    <section class="bar" aria-labelledby="kpi-title" data-testid="inventory-kpis">
      <div class="heading">
        <h2 id="kpi-title">Overview</h2>
        @if (thresholds(); as help) {
          <button
            mat-icon-button
            type="button"
            data-testid="kpi-thresholds"
            aria-label="Stock thresholds"
            #tip="matTooltip"
            [matTooltip]="help"
            (click)="tip.show()"
          >
            <mat-icon aria-hidden="true">help</mat-icon>
          </button>
        }
      </div>

      @if (state() === 'error') {
        <div class="error" role="alert" data-testid="kpi-error">
          <mat-icon aria-hidden="true">error</mat-icon>
          <span>The stock overview could not be loaded.</span>
          <button mat-stroked-button type="button" data-testid="kpi-retry" (click)="retry.emit()">
            <mat-icon aria-hidden="true">refresh</mat-icon>
            Retry
          </button>
        </div>
      }

      <div class="grid">
        @for (kpi of kpis(); track kpi.id) {
          <app-kpi-card
            [attr.data-testid]="'kpi-' + kpi.id"
            [label]="kpi.label"
            [icon]="kpi.icon"
            [value]="kpi.value"
            [state]="state()"
          />
        }
      </div>
    </section>
  `,
  styleUrl: './inventory-kpi-bar.component.scss',
})
export class InventoryKpiBarComponent {
  readonly summary = input<InventorySummaryResponse | null>(null);
  readonly state = input<KpiState>('loading');
  readonly retry = output<void>();

  private readonly locale = inject(LOCALE_ID);

  protected readonly kpis = computed<KpiView[]>(() => {
    const summary = this.summary();
    const count = (value: number | undefined) => (value === undefined ? '' : formatNumber(value, this.locale));
    const status = (id: string, value: number | undefined) => {
      const view = stockStatusView(id);
      return { id: id.toLowerCase(), label: view.label, icon: view.icon, value: count(value) };
    };
    const kpis: KpiView[] = [
      {
        id: 'total',
        label: 'Total stock',
        icon: 'inventory_2',
        value: summary ? formatKg(Number(summary.totalStockG), this.locale) : '',
      },
      { ...status('Healthy', summary ? Number(summary.healthyCount) : undefined), label: 'Healthy' },
      { ...status('Low', summary ? Number(summary.lowCount) : undefined), label: 'Low' },
      { ...status('Critical', summary ? Number(summary.criticalCount) : undefined), label: 'Critical' },
    ];
    if (summary && Number(summary.outOfStockCount) > 0) {
      kpis.push(status('OutOfStock', Number(summary.outOfStockCount)));
    }
    return kpis;
  });

  /** One complete sentence per threshold, formatted in the app locale. */
  protected readonly thresholds = computed(() => {
    const thresholds = this.summary()?.thresholds;
    if (!thresholds) return null;
    const low = Number(thresholds.lowG);
    const critical = Number(thresholds.criticalG);
    return `Low: up to ${this.weight(low)}. Critical: up to ${this.weight(critical)}. Out of stock: 0 g.`;
  });

  private weight(grams: number): string {
    return grams >= 1000 ? formatKg(grams, this.locale) : formatGrams(grams, this.locale);
  }
}
