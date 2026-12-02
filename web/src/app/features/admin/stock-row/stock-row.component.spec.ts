import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { InventoryResponse } from '../../../api/models/inventory-response';
import { StockRowComponent } from './stock-row.component';

describe('StockRowComponent', () => {
  async function render(stockG: number, selected = false, status = 'Healthy') {
    const item: InventoryResponse = { productId: 1, name: 'Ethiopia Yirgacheffe', stockG, lastMovementAt: null, status };
    const fixture = TestBed.createComponent(StockRowComponent);
    fixture.componentRef.setInput('item', item);
    fixture.componentRef.setInput('selected', selected);
    const choose = vi.fn();
    fixture.componentInstance.choose.subscribe(choose);
    await fixture.whenStable();
    return { fixture, choose };
  }

  it('shows the stock in grams and kilograms', async () => {
    await render(20000);

    await expect.element(page.getByTestId('stock-grams')).toHaveTextContent('20,000 g');
    await expect.element(page.getByTestId('stock-kg')).toHaveTextContent('20 kg');
  });

  it('keeps grams exact when converting to kilograms', async () => {
    await render(1250);

    await expect.element(page.getByTestId('stock-kg')).toHaveTextContent('1.25 kg');
  });

  it.each([
    ['Healthy', 'check_circle', 'Healthy'],
    ['Low', 'warning', 'Low stock'],
    ['Critical', 'error', 'Critical stock'],
    ['OutOfStock', 'block', 'Out of stock'],
    ['Discontinued', 'help', 'Discontinued'],
  ])('shows the server status %s as icon + text', async (status, icon, label) => {
    await render(1500, false, status);

    const chip = page.getByTestId('stock-status-chip');
    await expect.element(chip).toHaveAttribute('data-status', status);
    await expect.element(chip).toMatchTextContent(new RegExp(`${icon}\\s*${label}$`));
  });

  it('follows the server status, not a local threshold', async () => {
    await render(100_000, false, 'Low');

    await expect.element(page.getByTestId('stock-status-chip')).toMatchTextContent(/Low stock$/);
  });

  it('emits when chosen and reflects the selection', async () => {
    const { choose } = await render(20000, true);

    const button = page.getByRole('button', { name: 'Manage Ethiopia Yirgacheffe' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    await button.click();

    expect(choose).toHaveBeenCalledOnce();
  });
});
