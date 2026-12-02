import { ChangeDetectionStrategy, Component, computed, effect, inject, input, LOCALE_ID, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { CurrenciesResponse } from '../../../api/models/currencies-response';

/** "MXN - Mexican Peso": the ISO code and its name in the app locale (Intl.DisplayNames); the code alone if unnamed. */
export function currencyLabel(code: string, locale: string): string {
  let name: string | undefined;
  try {
    name = new Intl.DisplayNames([locale], { type: 'currency', fallback: 'none' }).of(code);
  } catch {
    name = undefined;
  }
  return name ? `${code} - ${name}` : code;
}

/**
 * Required currency picker fed by GET /pricing/currencies: only the allowed currencies, no free text, the default
 * preselected until the user picks another one. A failed load says so and offers a retry.
 */
@Component({
  selector: 'app-currency-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatSelectModule, ReactiveFormsModule],
  template: `
    <mat-form-field class="field">
      <mat-label>Currency</mat-label>
      <mat-select data-testid="currency-select" required [formControl]="control()">
        @for (option of options(); track option.code) {
          <mat-option [value]="option.code">{{ option.label }}</mat-option>
        }
      </mat-select>
      @if (currencies() === null && !failed()) {
        <mat-hint>Loading the allowed currencies.</mat-hint>
      }
      @if (control().hasError('required')) {
        <mat-error>Currency is required.</mat-error>
      }
    </mat-form-field>
    @if (failed()) {
      <div class="failed" data-testid="currencies-failed">
        <mat-icon aria-hidden="true">error</mat-icon>
        <span>The allowed currencies could not be loaded.</span>
        <button mat-stroked-button type="button" data-testid="currencies-retry" (click)="retry.emit()">
          <mat-icon aria-hidden="true">refresh</mat-icon>
          Retry
        </button>
      </div>
    }
  `,
  styles: `
    .field {
      width: 100%;
    }
    .failed {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      color: var(--mat-sys-error);
    }
    button {
      min-height: 44px;
    }
  `,
})
export class CurrencySelectComponent {
  readonly currencies = input<CurrenciesResponse | null>(null);
  /** The list could not be loaded (and no reload is running). */
  readonly failed = input(false);
  readonly retry = output<void>();
  readonly control = input.required<FormControl<string>>();

  private readonly locale = inject(LOCALE_ID);

  protected readonly options = computed(() =>
    (this.currencies()?.allowed ?? []).map((code) => ({ code, label: currencyLabel(code, this.locale) })),
  );

  constructor() {
    // Preselects the default once the list arrives, and replaces a value the API no longer allows.
    effect(() => {
      const currencies = this.currencies();
      const control = this.control();
      if (currencies !== null && !currencies.allowed.includes(control.value)) control.setValue(currencies.default);
    });
  }
}
