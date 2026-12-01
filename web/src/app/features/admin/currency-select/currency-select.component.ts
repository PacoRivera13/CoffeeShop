import { ChangeDetectionStrategy, Component, computed, effect, inject, input, LOCALE_ID } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CurrenciesResponse } from '../../../api/models/currencies-response';

/** "MXN - Mexican peso": the ISO code and its name in the app locale (Intl.DisplayNames); the code alone if unnamed. */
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
 * preselected until the user picks another one.
 */
@Component({
  selector: 'app-currency-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatFormFieldModule, MatSelectModule, ReactiveFormsModule],
  template: `
    <mat-form-field class="field">
      <mat-label>Currency</mat-label>
      <mat-select data-testid="currency-select" required [formControl]="control()">
        @for (option of options(); track option.code) {
          <mat-option [value]="option.code">{{ option.label }}</mat-option>
        }
      </mat-select>
      @if (currencies() === null) {
        <mat-hint>Loading the allowed currencies.</mat-hint>
      }
      @if (control().hasError('required')) {
        <mat-error>Currency is required.</mat-error>
      }
    </mat-form-field>
  `,
  styles: `
    .field {
      width: 100%;
    }
  `,
})
export class CurrencySelectComponent {
  readonly currencies = input<CurrenciesResponse | null>(null);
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
