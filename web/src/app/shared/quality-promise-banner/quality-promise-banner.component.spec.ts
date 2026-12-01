import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { QualityPromiseBannerComponent, QualityPromiseVariant } from './quality-promise-banner.component';

describe('QualityPromiseBannerComponent', () => {
  async function render(variant: QualityPromiseVariant) {
    const fixture = TestBed.createComponent(QualityPromiseBannerComponent);
    fixture.componentRef.setInput('variant', variant);
    await fixture.whenStable();
  }

  it('shows the hero promise as a named note with a decorative icon', async () => {
    await render('hero');

    await expect.element(page.getByRole('note', { name: 'Roastery Quality Promise' })).toBeVisible();
    await expect
      .element(page.getByRole('note', { name: 'Roastery Quality Promise' }))
      .toMatchTextContent(/Small-batch roasted\. Quality-checked before it ships\.$/);
    await expect.element(page.getByTestId('quality-promise-icon')).toHaveTextContent('workspace_premium');
    await expect.element(page.getByTestId('quality-promise-icon')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the strip promise', async () => {
    await render('strip');

    await expect
      .element(page.getByRole('note', { name: 'Roastery Quality Promise' }))
      .toMatchTextContent(/Roasted fresh to order and checked by our roasters, so every cup is one you'll love\.$/);
    await expect.element(page.getByTestId('quality-promise')).toHaveAttribute('data-variant', 'strip');
  });
});
