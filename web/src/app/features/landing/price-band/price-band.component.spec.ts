import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { PriceBandComponent } from './price-band.component';

describe('PriceBandComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(PriceBandComponent);
    await fixture.whenStable();
    return fixture;
  }

  it('states the price promise as a heading of two sentences', async () => {
    await render();

    await expect
      .element(page.getByRole('heading', { level: 2, name: 'Prices fixed when you order. Your invoice matches your cart.' }))
      .toBeVisible();
  });

  it('lists the three promises, each with an icon and text', async () => {
    await render();

    await expect.element(page.getByText('Keeps the price you saw.')).toBeVisible();
    const items = [...document.querySelectorAll('.promises li')];
    expect(items.map((item) => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      expect.stringContaining('Keeps the price you saw.'),
      expect.stringContaining('valid for five minutes'),
      expect.stringContaining('returns its grams to the stock count'),
    ]);
    for (const item of items) expect(item.querySelector('mat-icon')).not.toBeNull();
  });

  it('shows the photograph with its own alt text', async () => {
    await render();

    await expect.element(page.getByRole('img', { name: 'Folded jute coffee sacks stacked on each other' })).toBeVisible();
  });
});
