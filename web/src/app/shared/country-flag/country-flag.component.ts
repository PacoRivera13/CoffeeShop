import { ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { hasFlag } from 'country-flag-icons';

/** Name for a missing or unrecognised country code, shown with a globe instead of a flag. */
export const UNKNOWN_ORIGIN = 'Unknown origin';

/**
 * An SVG country flag (never an emoji: Windows browsers render flag emoji as letters), named by
 * Intl.DisplayNames in the app locale. The flag files are self-hosted from country-flag-icons under /flags.
 */
@Component({
  selector: 'app-country-flag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  host: {
    role: 'img',
    '[attr.aria-label]': 'name()',
    '[attr.data-code]': 'knownCode()',
    'data-testid': 'country-flag',
  },
  template: `
    @if (knownCode(); as known) {
      <img [src]="'flags/' + known + '.svg'" alt="" width="24" height="16" decoding="async" />
    } @else {
      <mat-icon aria-hidden="true">public</mat-icon>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      flex: none;
    }
    img {
      display: block;
      width: 24px;
      height: 16px;
      border-radius: 2px;
      outline: 1px solid var(--mat-sys-outline-variant);
      object-fit: cover;
    }
  `,
})
export class CountryFlagComponent {
  /** ISO 3166-1 alpha-2 code; null or unknown shows a globe. */
  readonly code = input<string | null | undefined>(null);

  private readonly locale = inject(LOCALE_ID);
  private readonly regions = new Intl.DisplayNames([this.locale], { type: 'region', fallback: 'none' });

  protected readonly knownCode = computed(() => {
    const code = this.code()?.toUpperCase() ?? null;
    return code !== null && /^[A-Z]{2}$/.test(code) && hasFlag(code) && this.regionName(code) !== null ? code : null;
  });

  /** The country name in the app locale, or UNKNOWN_ORIGIN. */
  readonly name = computed(() => {
    const code = this.knownCode();
    return code === null ? UNKNOWN_ORIGIN : this.regionName(code)!;
  });

  private regionName(code: string): string | null {
    try {
      return this.regions.of(code) ?? null;
    } catch {
      return null;
    }
  }
}
