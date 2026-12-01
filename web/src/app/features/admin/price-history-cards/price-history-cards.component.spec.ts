import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { priceHistory } from '../../../../../testing/fixtures';
import { PriceHistoryCardsComponent } from './price-history-cards.component';

describe('PriceHistoryCardsComponent', () => {
  beforeEach(async () => {
    const fixture = TestBed.createComponent(PriceHistoryCardsComponent);
    fixture.componentRef.setInput('history', priceHistory);
    await fixture.whenStable();
  });

  it('stacks the prices as cards, newest first', async () => {
    const cards = page.getByTestId('price-card');
    expect(cards.all()).toHaveLength(3);

    await expect.element(cards.nth(0)).toMatchTextContent(/320\.00/);
    await expect.element(cards.nth(0).getByTestId('price-effective-from')).toMatchTextContent(/Jan 1, 2027/);
    await expect.element(cards.nth(2)).toMatchTextContent(/280\.00/);
  });

  it('marks only the current price, with an icon and text', async () => {
    await expect.element(page.getByTestId('price-card').nth(1).getByTestId('current-chip')).toHaveTextContent('Current');
    expect(page.getByTestId('current-chip').all()).toHaveLength(1);
  });

  it('styles each item by its API status, always with icon + text', async () => {
    const items = page.getByTestId('price-card');

    // Newest first: 2027 Scheduled, 2026-06 Current, 2026-01 Superseded.
    expect(items.elements().map((item) => item.getAttribute('data-status'))).toEqual(['Scheduled', 'Current', 'Superseded']);
    await expect.element(items.nth(0).getByTestId('status-chip')).toMatchTextContent(/schedule\s*Scheduled for Jan 1, 2027$/);
    await expect.element(items.nth(1).getByTestId('status-chip')).toMatchTextContent(/check_circle\s*Current$/);
    await expect.element(items.nth(2).getByTestId('status-chip')).toMatchTextContent(/history\s*Superseded$/);

    const current = getComputedStyle(items.nth(1).element());
    expect(current.boxShadow).toContain('4px');
    expect(getComputedStyle(items.nth(1).getByTestId('price').element()).fontWeight).toBe('700');
    expect(getComputedStyle(items.nth(0).element()).outlineStyle).toBe('dashed');
  });
});
