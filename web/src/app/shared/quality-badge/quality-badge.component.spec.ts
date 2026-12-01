import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { QualityBadgeComponent } from './quality-badge.component';

describe('QualityBadgeComponent', () => {
  it('names the promise next to a decorative verified icon', async () => {
    const fixture = TestBed.createComponent(QualityBadgeComponent);
    await fixture.whenStable();
    const icon = page.getByTestId('quality-badge-icon');

    await expect.element(page.getByTestId('quality-badge')).toMatchTextContent(/Roastery Quality Promise$/);
    await expect.element(icon).toHaveTextContent('verified');
    await expect.element(icon).toHaveAttribute('aria-hidden', 'true');
  });
});
