import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { CountryFlagComponent } from './country-flag.component';

describe('CountryFlagComponent', () => {
  async function render(code: string | null, locale = 'en-US') {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: locale }] });
    const fixture = TestBed.createComponent(CountryFlagComponent);
    fixture.componentRef.setInput('code', code);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the SVG flag of a known code, named in the app locale', async () => {
    const host = await render('MX');

    await expect.element(page.getByRole('img', { name: 'Mexico' })).toHaveAttribute('data-code', 'MX');
    const img = host.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('flags/MX.svg');
    expect(img.getAttribute('alt')).toBe('');
  });

  it('names the country with the injected LOCALE_ID', async () => {
    await render('DE', 'es-MX');

    await expect.element(page.getByRole('img', { name: 'Alemania' })).toBeVisible();
  });

  it.each([null, '', 'XX', 'mexico', '12'])('shows a globe for %s', async (code) => {
    const host = await render(code);

    await expect.element(page.getByRole('img', { name: 'Unknown origin' })).toBeVisible();
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('mat-icon')?.textContent?.trim()).toBe('public');
  });
});
