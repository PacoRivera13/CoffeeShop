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
    '[attr.role]': "decorative() ? null : 'img'",
    '[attr.aria-label]': 'decorative() ? null : name()',
    '[attr.aria-hidden]': "decorative() ? 'true' : null",
    '[attr.data-code]': 'knownCode()',
    'data-testid': 'country-flag',
  },
  template: `
    @if (knownCode(); as known) {
      <img [src]="'flags/' + known + '.svg'" alt="" width="24" height="16" decoding="async" data-testid="flag-image" />
    } @else {
      <mat-icon aria-hidden="true" data-testid="flag-globe">public</mat-icon>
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
  /** True when the country name is visible next to the flag, so the flag is hidden from assistive technology. */
  readonly decorative = input(false);

  private readonly locale = inject(LOCALE_ID);

  /** The code when a flag and a country name exist for it, else null. */
  protected readonly knownCode = computed(() => {
    const code = normalizedCode(this.code());
    return code !== null && countryName(code, this.locale) !== null ? code : null;
  });

  /** The country name in the app locale, or UNKNOWN_ORIGIN. */
  readonly name = computed(() => countryName(this.code(), this.locale) ?? UNKNOWN_ORIGIN);
}

function normalizedCode(code: string | null | undefined): string | null {
  const upper = code?.toUpperCase() ?? null;
  return upper !== null && /^[A-Z]{2}$/.test(upper) && hasFlag(upper) ? upper : null;
}

/**
 * The name of a country that has a flag, in the given locale (Intl.DisplayNames), or null for a missing or
 * unknown code. Shared with views that print the name next to a decorative flag.
 */
export function countryName(code: string | null | undefined, locale: string): string | null {
  const known = normalizedCode(code);
  if (known === null) return null;
  try {
    return new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' }).of(known) ?? null;
  } catch {
    return null;
  }
}
