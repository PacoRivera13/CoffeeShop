import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { page } from 'vitest/browser';
import { CurrenciesResponse } from '../../../api/models/currencies-response';
import { currencies } from '../../../../../testing/fixtures';
import { CurrencySelectComponent, currencyLabel } from './currency-select.component';

describe('CurrencySelectComponent', () => {
  async function render(list: CurrenciesResponse | null, value = '', locale = 'en-US') {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
    const control = new FormControl(value, { nonNullable: true, validators: Validators.required });
    const fixture = TestBed.createComponent(CurrencySelectComponent);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('currencies', list);
    await fixture.whenStable();
    return { fixture, control };
  }

  it('preselects the default currency once the list arrives', async () => {
    const { fixture, control } = await render(null);
    await expect.element(page.getByText('Loading the allowed currencies.')).toBeVisible();

    fixture.componentRef.setInput('currencies', currencies);
    await fixture.whenStable();

    expect(control.value).toBe('MXN');
    await expect.element(page.getByTestId('currency-select')).toMatchTextContent(/^MXN - Mexican Peso$/);
  });

  it('offers only the allowed currencies, labelled with code and name', async () => {
    await render(currencies);

    await expect.element(page.getByRole('textbox', { name: 'Currency' })).not.toBeInTheDocument();
    await page.getByRole('combobox', { name: 'Currency' }).click();

    expect(page.getByRole('option').elements().map((option) => option.textContent?.trim())).toEqual([
      'MXN - Mexican Peso',
      'USD - US Dollar',
    ]);
  });

  it('keeps a valid choice and replaces one the API no longer allows', async () => {
    const { control } = await render(currencies, 'USD');
    expect(control.value).toBe('USD');

    TestBed.resetTestingModule();
    const second = await render(currencies, 'EUR');
    expect(second.control.value).toBe('MXN');
  });

  it('names currencies in the injected locale', () => {
    expect(currencyLabel('MXN', 'es-MX')).toMatch(/^MXN - peso mexicano$/i);
    expect(currencyLabel('ZZZ', 'en-US')).toBe('ZZZ');
  });
});
