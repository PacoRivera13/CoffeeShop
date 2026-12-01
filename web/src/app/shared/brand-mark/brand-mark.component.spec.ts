import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { BrandMarkComponent, BrandMarkVariant } from './brand-mark.component';

describe('BrandMarkComponent', () => {
  async function render(variant: BrandMarkVariant, decorative = false) {
    const fixture = TestBed.createComponent(BrandMarkComponent);
    fixture.componentRef.setInput('variant', variant);
    fixture.componentRef.setInput('decorative', decorative);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('is an image named Roastery by default', async () => {
    const host = await render('mark');

    await expect.element(page.getByRole('img', { name: 'Roastery' })).toHaveAttribute('data-variant', 'mark');
    expect(host.querySelector('.wordmark')).toBeNull();
  });

  it('adds the wordmark in the lockup and keeps a single accessible name', async () => {
    const host = await render('lockup');

    await expect.element(page.getByRole('img', { name: 'Roastery' })).toHaveAttribute('data-variant', 'lockup');
    expect(host.querySelector('.wordmark')?.textContent).toBe('Roastery');
    expect(host.querySelector('.wordmark')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('hides itself from assistive technology when decorative', async () => {
    const host = await render('lockup', true);

    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.hasAttribute('role')).toBe(false);
    expect(host.hasAttribute('aria-label')).toBe(false);
  });

  it('colors the mark through theme tokens, never raw colors', async () => {
    const host = await render('mark');

    expect(host.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(getComputedStyle(host.querySelector('.bean')!).fill).not.toBe('none');
    expect(getComputedStyle(host.querySelector('.crease')!).fill).toBe('none');
  });

  it('keeps a visible crease stroke at 16 px', async () => {
    const host = await render('mark');
    host.style.setProperty('--brand-mark-size', '16px');

    const svg = host.querySelector('svg')!;
    expect(Math.round(svg.getBoundingClientRect().width)).toBe(16);
    expect(parseFloat(getComputedStyle(host.querySelector('.crease')!).strokeWidth)).toBeGreaterThanOrEqual(1.5);
  });
});
