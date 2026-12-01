import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { KpiCardComponent, KpiState } from './kpi-card.component';

describe('KpiCardComponent', () => {
  async function render(state: KpiState, value = '4') {
    const fixture = TestBed.createComponent(KpiCardComponent);
    fixture.componentRef.setInput('label', 'Healthy');
    fixture.componentRef.setInput('icon', 'check_circle');
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('state', state);
    await fixture.whenStable();
  }

  it('shows the figure with its icon and label', async () => {
    await render('ready');

    const card = page.getByRole('group', { name: 'Healthy' });
    await expect.element(card).toHaveAttribute('data-state', 'ready');
    await expect.element(page.getByTestId('kpi-value')).toHaveTextContent('4');
    await expect.element(page.getByTestId('kpi-icon')).toHaveTextContent('check_circle');
    await expect.element(page.getByTestId('kpi-icon')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows a skeleton and announces loading', async () => {
    await render('loading');

    await expect.element(page.getByRole('group', { name: 'Healthy' })).toHaveAttribute('aria-busy', 'true');
    await expect.element(page.getByTestId('kpi-skeleton')).toBeInTheDocument();
    await expect.element(page.getByTestId('kpi-value')).not.toBeInTheDocument();
  });

  it('says the figure is not available on error, with icon and text', async () => {
    await render('error');

    await expect.element(page.getByTestId('kpi-unavailable')).toMatchTextContent(/cloud_off\s*Not available$/);
    await expect.element(page.getByTestId('kpi-value')).not.toBeInTheDocument();
  });
});
