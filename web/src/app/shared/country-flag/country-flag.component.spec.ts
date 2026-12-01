import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { CountryFlagComponent, countryName } from './country-flag.component';

describe('CountryFlagComponent', () => {
  async function render(code: string | null, { locale = 'en-US', decorative = false } = {}) {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
    const fixture = TestBed.createComponent(CountryFlagComponent);
    fixture.componentRef.setInput('code', code);
    fixture.componentRef.setInput('decorative', decorative);
    await fixture.whenStable();
  }

  it('shows the SVG flag of a known code, named in the app locale', async () => {
    await render('MX');

    await expect.element(page.getByRole('img', { name: 'Mexico' })).toHaveAttribute('data-code', 'MX');
    await expect.element(page.getByTestId('flag-image')).toHaveAttribute('src', 'flags/MX.svg');
    await expect.element(page.getByTestId('flag-image')).toHaveAttribute('alt', '');
  });

  it('names the country with the injected LOCALE_ID', async () => {
    await render('DE', { locale: 'es-MX' });

    await expect.element(page.getByRole('img', { name: 'Alemania' })).toBeVisible();
  });

  it('hides a decorative flag from assistive technology', async () => {
    await render('MX', { decorative: true });

    const flag = page.getByTestId('country-flag');
    await expect.element(flag).toHaveAttribute('aria-hidden', 'true');
    await expect.element(flag).not.toHaveAttribute('role');
    await expect.element(page.getByTestId('flag-image')).toBeInTheDocument();
  });

  it.each([null, '', 'XX', 'mexico', '12'])('shows a globe for %s', async (code) => {
    await render(code);

    await expect.element(page.getByRole('img', { name: 'Unknown origin' })).toBeVisible();
    await expect.element(page.getByTestId('flag-image')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('flag-globe')).toHaveTextContent('public');
  });

  it('exposes the same country names to views that print them', () => {
    expect(countryName('gt', 'en-US')).toBe('Guatemala');
    expect(countryName('XX', 'en-US')).toBeNull();
    expect(countryName(null, 'en-US')).toBeNull();
  });
});
