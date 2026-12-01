import { TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { BrandMarkComponent, BrandMarkVariant } from './brand-mark.component';

/** WCAG relative luminance of a computed `rgb(r, g, b)` color. */
function luminance(color: string): number {
  const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((part) => {
    const c = Number(part) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe('BrandMarkComponent', () => {
  afterEach(() => document.documentElement.removeAttribute('data-theme'));

  async function render(variant: BrandMarkVariant, decorative = false) {
    const fixture = TestBed.createComponent(BrandMarkComponent);
    fixture.componentRef.setInput('variant', variant);
    fixture.componentRef.setInput('decorative', decorative);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('is an image named Roastery by default', async () => {
    await render('mark');

    await expect.element(page.getByRole('img', { name: 'Roastery' })).toHaveAttribute('data-variant', 'mark');
    await expect.element(page.getByTestId('brand-wordmark')).not.toBeInTheDocument();
  });

  it('adds the wordmark in the lockup and keeps a single accessible name', async () => {
    await render('lockup');

    await expect.element(page.getByRole('img', { name: 'Roastery' })).toHaveAttribute('data-variant', 'lockup');
    await expect.element(page.getByTestId('brand-wordmark')).toHaveTextContent('Roastery');
    await expect.element(page.getByTestId('brand-wordmark')).toHaveAttribute('aria-hidden', 'true');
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
  });

  it.each(['light', 'dark'])('keeps the crease visible on the bean in the %s theme', async (scheme) => {
    document.documentElement.setAttribute('data-theme', scheme);
    await render('mark');

    const bean = getComputedStyle(page.getByTestId('brand-bean').element()).fill;
    const crease = getComputedStyle(page.getByTestId('brand-crease').element()).stroke;
    expect(contrast(bean, crease)).toBeGreaterThanOrEqual(3);
  });

  it('keeps visible strokes at 16 px', async () => {
    const host = await render('mark');
    host.style.setProperty('--brand-mark-size', '16px');

    expect(Math.round(page.getByTestId('brand-svg').element().getBoundingClientRect().width)).toBe(16);
    for (const id of ['brand-crease', 'brand-steam']) {
      expect(parseFloat(getComputedStyle(page.getByTestId(id).element()).strokeWidth), id).toBeGreaterThanOrEqual(1.5);
    }
  });
});
