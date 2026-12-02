import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatTooltipHarness } from '@angular/material/tooltip/testing';
import { page } from 'vitest/browser';
import { InventorySummaryResponse } from '../../../api/models/inventory-summary-response';
import { inventorySummary } from '../../../../../testing/fixtures';
import { KpiState } from '../../../shared/kpi-card/kpi-card.component';
import { InventoryKpiBarComponent } from './inventory-kpi-bar.component';

describe('InventoryKpiBarComponent', () => {
  async function render(summary: InventorySummaryResponse | null, state: KpiState, width = 1280) {
    await page.viewport(width, 800);
    const fixture = TestBed.createComponent(InventoryKpiBarComponent);
    fixture.componentRef.setInput('summary', summary);
    fixture.componentRef.setInput('state', state);
    const retry = vi.fn();
    fixture.componentInstance.retry.subscribe(retry);
    await fixture.whenStable();
    return { fixture, retry };
  }

  const value = (id: string) => page.getByTestId(`kpi-${id}`).getByTestId('kpi-value');

  it('shows total stock in kg and the count per status, with icons', async () => {
    await render({ ...inventorySummary, totalStockG: 21500, healthyCount: 7, lowCount: 1, criticalCount: 1 }, 'ready');

    await expect.element(value('total')).toHaveTextContent('21.5 kg');
    await expect.element(value('healthy')).toHaveTextContent('7');
    await expect.element(value('low')).toHaveTextContent('1');
    await expect.element(value('critical')).toHaveTextContent('1');
    await expect.element(page.getByTestId('kpi-critical').getByTestId('kpi-icon')).toHaveTextContent('error');
    await expect.element(page.getByTestId('kpi-low').getByTestId('kpi-icon')).toHaveTextContent('warning');
    await expect.element(page.getByTestId('kpi-healthy').getByTestId('kpi-icon')).toHaveTextContent('check_circle');
    await expect.element(page.getByTestId('kpi-outofstock')).not.toBeInTheDocument();
  });

  it('adds an Out of stock card only when some product has 0 g', async () => {
    await render({ ...inventorySummary, outOfStockCount: 3 }, 'ready');

    await expect.element(value('outofstock')).toHaveTextContent('3');
    await expect.element(page.getByTestId('kpi-outofstock').getByTestId('kpi-icon')).toHaveTextContent('block');
  });

  it('explains the thresholds from the response in a tooltip', async () => {
    const { fixture } = await render({ ...inventorySummary, thresholds: { lowG: 3000, criticalG: 750 } }, 'ready');
    const tooltip = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatTooltipHarness);

    await tooltip.show();

    expect(await tooltip.getTooltipText()).toBe('Low: up to 3 kg. Critical: up to 750 g. Out of stock: 0 g.');
    await expect.element(page.getByRole('button', { name: 'Stock thresholds' })).toBeVisible();
  });

  it('opens the thresholds on a tap, without hover', async () => {
    const { fixture } = await render(inventorySummary, 'ready');
    const tooltip = await TestbedHarnessEnvironment.loader(fixture).getHarness(MatTooltipHarness);

    // A bare click event: no hover and no long press.
    (page.getByTestId('kpi-thresholds').element() as HTMLElement).click();

    await expect.poll(() => tooltip.isOpen()).toBe(true);
  });

  it('shows skeletons while loading', async () => {
    await render(null, 'loading');

    expect(page.getByTestId('kpi-skeleton').elements()).toHaveLength(4);
    await expect.element(page.getByTestId('kpi-thresholds')).not.toBeInTheDocument();
  });

  it('offers a retry on error', async () => {
    const { retry } = await render(null, 'error');

    await expect.element(page.getByRole('alert')).toMatchTextContent(/The stock overview could not be loaded\./);
    await page.getByRole('button', { name: 'Retry' }).click();

    expect(retry).toHaveBeenCalledOnce();
  });

  it('uses 4 columns on expanded screens and 2 on compact ones', async () => {
    await render(inventorySummary, 'ready', 1280);
    const top = (id: string) => page.getByTestId(`kpi-${id}`).element().getBoundingClientRect().top;
    expect(top('critical')).toBe(top('total'));

    await page.viewport(360, 800);
    await expect.poll(() => top('low') > top('total')).toBe(true);
    expect(top('healthy')).toBe(top('total'));
  });
});
