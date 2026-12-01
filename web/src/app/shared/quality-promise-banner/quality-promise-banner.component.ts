import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type QualityPromiseVariant = 'hero' | 'strip';

/**
 * Roastery's quality promise: its own commitment, with no certification seals or unverifiable superlatives.
 * The hero variant sits in the catalog hero; the strip sits on the cart page above the checkout button.
 */
@Component({
  selector: 'app-quality-promise-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  host: {
    role: 'note',
    'aria-label': 'Roastery Quality Promise',
    'data-testid': 'quality-promise',
    '[attr.data-variant]': 'variant()',
    '[class.strip]': "variant() === 'strip'",
  },
  template: `
    <mat-icon aria-hidden="true" data-testid="quality-promise-icon">workspace_premium</mat-icon>
    @if (variant() === 'hero') {
      <p>Small-batch roasted. Quality-checked before it ships.</p>
    } @else {
      <p>Roasted fresh to order and checked by our roasters, so every cup is one you'll love.</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 8px;
      font: var(--mat-sys-title-small);
    }
    :host(.strip) {
      padding: 12px 16px;
      border-radius: 12px;
      background: var(--mat-sys-tertiary-container);
      color: var(--mat-sys-on-tertiary-container);
      font: var(--mat-sys-body-medium);
    }
    p {
      margin: 0;
    }
    mat-icon {
      flex: none;
    }
  `,
})
export class QualityPromiseBannerComponent {
  readonly variant = input<QualityPromiseVariant>('hero');
}
