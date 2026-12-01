import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { QualityPromiseBannerComponent, QualityPromiseVariant } from './quality-promise-banner.component';

describe('QualityPromiseBannerComponent', () => {
  async function render(variant: QualityPromiseVariant) {
    const fixture = TestBed.createComponent(QualityPromiseBannerComponent);
    fixture.componentRef.setInput('variant', variant);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the hero promise as a named note with a decorative icon', async () => {
    const host = await render('hero');

    await expect.element(page.getByRole('note', { name: 'Roastery Quality Promise' })).toBeVisible();
    await expect.element(page.getByText('Small-batch roasted. Quality-checked before it ships.')).toBeVisible();
    expect(host.querySelector('mat-icon')?.textContent?.trim()).toBe('workspace_premium');
    expect(host.querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the strip promise', async () => {
    await render('strip');

    await expect
      .element(page.getByText("Roasted fresh to order and checked by our roasters, so every cup is one you'll love."))
      .toBeVisible();
    await expect.element(page.getByTestId('quality-promise')).toHaveAttribute('data-variant', 'strip');
  });
});
