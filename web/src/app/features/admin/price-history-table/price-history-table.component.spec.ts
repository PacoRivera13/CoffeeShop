import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { priceHistory } from '../../../../../testing/fixtures';
import { PriceHistoryTableComponent } from './price-history-table.component';

describe('PriceHistoryTableComponent', () => {
  beforeEach(async () => {
    const fixture = TestBed.createComponent(PriceHistoryTableComponent);
    fixture.componentRef.setInput('history', priceHistory);
    await fixture.whenStable();
  });

  it('lists prices newest first', async () => {
    await expect.element(page.getByRole('table', { name: 'Price history' })).toBeVisible();
    // Intl puts a narrow no-break space before AM; compare with plain spaces.
    const dates = page
      .getByTestId('price-effective-from')
      .all()
      .map((cell) => cell.element().textContent!.replace(/\s+/gu, ' ').trim());

    expect(dates).toEqual(['Jan 1, 2027, 12:00:00 AM', 'Jun 1, 2026, 12:00:00 AM', 'Jan 1, 2026, 12:00:00 AM']);
  });

  it('marks only the current price, with an icon and text', async () => {
    const rows = page.getByTestId('price-row');

    await expect.element(rows.nth(1).getByTestId('current-chip')).toHaveTextContent('Current');
    await expect.element(rows.nth(1)).toMatchTextContent(/300\.00/);
    expect(page.getByTestId('current-chip').all()).toHaveLength(1);
  });

  it('styles each item by its API status, always with icon + text', async () => {
    const items = page.getByTestId('price-row');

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
