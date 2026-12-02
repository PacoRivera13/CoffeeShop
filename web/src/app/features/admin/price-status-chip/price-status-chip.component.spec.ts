import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { PriceStatusChipComponent } from './price-status-chip.component';

describe('PriceStatusChipComponent', () => {
  async function render(status: string, effectiveFrom = '2027-01-08T00:00:00Z') {
    const fixture = TestBed.createComponent(PriceStatusChipComponent);
    fixture.componentRef.setInput('status', status);
    fixture.componentRef.setInput('effectiveFrom', effectiveFrom);
    await fixture.whenStable();
  }

  it.each([
    ['Current', 'check_circle', /^Current$/],
    ['Scheduled', 'schedule', /^Scheduled for Jan 8, 2027$/],
    ['Superseded', 'history', /^Superseded$/],
    ['Withdrawn', 'help', /^Withdrawn$/],
  ])('shows %s as icon + text', async (status, icon, text) => {
    await render(status);

    const chip = page.getByTestId('status-chip');
    await expect.element(chip).toHaveAttribute('data-status', status);
    await expect.element(page.getByTestId('status-icon')).toHaveTextContent(icon);
    await expect.element(page.getByTestId('status-icon')).toHaveAttribute('aria-hidden', 'true');
    expect(chip.element().textContent?.replace(icon, '').trim()).toMatch(text);
  });

  it('keeps the current-chip test id for the current price', async () => {
    await render('Current');

    await expect.element(page.getByTestId('current-chip')).toHaveTextContent('Current');
  });

  it('shows the scheduled date in UTC', async () => {
    await render('Scheduled', '2027-01-08T00:00:00Z');

    await expect.element(page.getByTestId('status-chip')).toMatchTextContent(/Jan 8, 2027$/);
  });
});
