import { ChangeDetectionStrategy, Component, computed, input, LOCALE_ID, inject } from '@angular/core';

@Component({
  selector: 'app-price-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="price tabular-nums" data-testid="price" [class.strong]="strong()">{{ formatted() }}</span>`,
  styles: `
    .price {
      font: var(--mat-sys-title-medium);
      color: inherit;
      white-space: nowrap;
    }
    .strong {
      font-weight: 700;
    }
  `,
})
export class PriceBadgeComponent {
  readonly amount = input.required<number>();
  readonly currency = input.required<string>();
  readonly locale = input<string>(inject(LOCALE_ID));
  /** Bold, e.g. for the current price in a history. */
  readonly strong = input(false);

  protected readonly formatted = computed(() => {
    try {
      return new Intl.NumberFormat(this.locale(), { style: 'currency', currency: this.currency() }).format(this.amount());
    } catch {
      // An unknown currency code still shows the amount instead of breaking the page.
      return `${this.amount().toFixed(2)} ${this.currency()}`;
    }
  });
}
