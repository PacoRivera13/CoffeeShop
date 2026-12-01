import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { QualityBadgeComponent } from './quality-badge.component';

describe('QualityBadgeComponent', () => {
  it('names the promise next to a decorative verified icon', async () => {
    const fixture = TestBed.createComponent(QualityBadgeComponent);
    await fixture.whenStable();
    const icon = (fixture.nativeElement as HTMLElement).querySelector('mat-icon')!;

    await expect.element(page.getByText('Roastery Quality Promise')).toBeVisible();
    expect(icon.textContent?.trim()).toBe('verified');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });
});
