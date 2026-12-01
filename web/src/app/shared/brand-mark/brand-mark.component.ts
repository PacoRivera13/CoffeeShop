import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BrandMarkVariant = 'mark' | 'lockup';

/**
 * The Roastery brand, defined only here: a bean tilted 30 degrees whose crease rises into a steam curl, plus the
 * "Roastery" wordmark in the lockup. Colors come from theme tokens, so it follows light and dark themes.
 * Decorative next to visible brand text (aria-hidden); otherwise an image named "Roastery".
 */
@Component({
  selector: 'app-brand-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.lockup]': "variant() === 'lockup'",
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': "decorative() ? null : 'Roastery'",
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
    '[attr.data-variant]': 'variant()',
    'data-testid': 'brand-mark',
  },
  template: `
    <svg class="mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <ellipse class="bean" cx="13" cy="20" rx="8" ry="10.5" transform="rotate(30 13 20)" />
      <path
        class="crease"
        d="M9 26.5 C11.5 24 10.5 21.5 13 20 S16.5 14.5 17.6 12 C19 9 22 9 22.5 6 S20.5 2.5 23 1.5"
      />
    </svg>
    @if (variant() === 'lockup') {
      <span class="wordmark" aria-hidden="true">Roastery</span>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.35em;
      line-height: 1;
    }
    .mark {
      width: var(--brand-mark-size, 1.5em);
      height: var(--brand-mark-size, 1.5em);
      flex: none;
    }
    .bean {
      fill: var(--mat-sys-primary);
    }
    .crease {
      fill: none;
      stroke: var(--mat-sys-tertiary);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .wordmark {
      font-family: var(--mat-sys-headline-medium-font);
      font-weight: 600;
      letter-spacing: 0.01em;
      color: currentColor;
    }
  `,
})
export class BrandMarkComponent {
  readonly variant = input<BrandMarkVariant>('mark');
  /** True when visible "Roastery" text sits next to the mark, so it is hidden from assistive technology. */
  readonly decorative = input(false);
}
