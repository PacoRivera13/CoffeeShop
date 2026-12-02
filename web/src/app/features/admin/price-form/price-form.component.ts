import { ChangeDetectionStrategy, Component, effect, inject, input, output, viewChild } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroupDirective,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CurrenciesResponse } from '../../../api/models/currencies-response';
import { todayUtc } from '../admin-rules';
import { CurrencySelectComponent } from '../currency-select/currency-select.component';

export interface NewPrice {
  amount: number;
  currency: string;
  /** yyyy-MM-dd, read by the API as midnight UTC. */
  effectiveFrom: string;
}

/** A server rejection that belongs to the date field. */
export type PriceDateConflict = 'duplicate' | 'past' | null;

/** Creates a price. Prices are append-only, so there is no edit mode. */
@Component({
  selector: 'app-price-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CurrencySelectComponent,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
  ],
  template: `
    <mat-card appearance="outlined" data-testid="price-form">
      <mat-card-header>
        <mat-card-title><h2 class="title">New price</h2></mat-card-title>
        <mat-card-subtitle>Prices are append-only: add a new one to change a price.</mat-card-subtitle>
      </mat-card-header>
      <mat-card-content>
        <form class="form" novalidate [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field>
            <mat-label>Amount</mat-label>
            <input matInput type="number" inputmode="decimal" min="0.01" step="0.01" formControlName="amount" />
            @if (form.controls.amount.hasError('required')) {
              <mat-error>Amount is required.</mat-error>
            } @else if (form.controls.amount.hasError('min')) {
              <mat-error>Amount must be greater than 0.</mat-error>
            }
          </mat-form-field>
          <app-currency-select
            [currencies]="currencies()"
            [failed]="currenciesFailed()"
            [control]="form.controls.currency"
            (retry)="retryCurrencies.emit()"
          />
          <mat-form-field>
            <mat-label>Effective from (UTC)</mat-label>
            <input matInput type="date" data-testid="effective-from" [min]="minDate()" formControlName="effectiveFrom" />
            <mat-hint>Starts at 00:00 UTC on this day.</mat-hint>
            @if (form.controls.effectiveFrom.hasError('required')) {
              <mat-error>Effective date is required.</mat-error>
            } @else if (form.controls.effectiveFrom.hasError('past')) {
              <mat-error>Choose today or a later date.</mat-error>
            } @else if (form.controls.effectiveFrom.hasError('duplicate')) {
              <mat-error>A price already starts on this date.</mat-error>
            }
          </mat-form-field>
          <button mat-flat-button type="submit" class="submit" data-testid="save-price" [disabled]="pending()">
            @if (pending()) {
              <mat-spinner diameter="20" aria-hidden="true" />
            } @else {
              <mat-icon aria-hidden="true">add</mat-icon>
            }
            {{ pending() ? 'Saving…' : 'Add price' }}
          </button>
        </form>
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .title {
      margin: 0;
      font: var(--mat-sys-title-large);
    }
    .form {
      display: grid;
      gap: 8px;
      margin-top: 16px;
    }
    .submit {
      min-height: 44px;
      justify-self: start;
    }
    mat-spinner {
      display: inline-block;
      margin-inline-end: 8px;
    }
  `,
})
export class PriceFormComponent {
  readonly pending = input(false);
  /** Allowed currencies and the default, from GET /pricing/currencies; null while loading. */
  readonly currencies = input<CurrenciesResponse | null>(null);
  readonly currenciesFailed = input(false);
  readonly retryCurrencies = output<void>();
  /** Set by the page from a 409 or 422 response; shown on the date field. */
  readonly conflict = input<PriceDateConflict>(null);
  readonly save = output<NewPrice>();

  private readonly formDirective = viewChild.required(FormGroupDirective);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],
    currency: ['', Validators.required],
    effectiveFrom: ['', [Validators.required, notBeforeTodayUtc]],
  });

  constructor() {
    effect(() => {
      const conflict = this.conflict();
      const control = this.form.controls.effectiveFrom;
      if (conflict === null) {
        // Drops a server error from an earlier attempt (e.g. after switching SKU); validators run again.
        control.updateValueAndValidity();
        return;
      }
      control.setErrors({ ...control.errors, [conflict]: true });
      control.markAsTouched();
    });
  }

  /** Clears the amount and date after a save; the currency stays. resetForm also clears the submitted state. */
  reset(): void {
    this.formDirective().resetForm({ amount: null, currency: this.form.controls.currency.value, effectiveFrom: '' });
  }

  /** Today in UTC, read on every check so a page left open past midnight UTC moves on. */
  protected minDate(): string {
    return todayUtc();
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { amount, currency, effectiveFrom } = this.form.getRawValue();
    this.save.emit({ amount: Number(amount), currency, effectiveFrom });
  }
}

/** yyyy-MM-dd strings compare correctly as text; today is read at validation time. */
function notBeforeTodayUtc(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value < todayUtc() ? { past: true } : null;
}
