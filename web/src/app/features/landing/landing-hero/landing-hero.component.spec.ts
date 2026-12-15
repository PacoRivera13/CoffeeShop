import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { page } from 'vitest/browser';
import { LandingHeroComponent } from './landing-hero.component';

describe('LandingHeroComponent', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LandingHeroComponent);
    await fixture.whenStable();
    return fixture;
  }

  it('names the category with one hard fact', async () => {
    await render();

    await expect
      .element(page.getByRole('heading', { level: 1, name: 'Single-origin coffee beans, by the bag' }))
      .toBeVisible();
    await expect.element(page.getByText('500 g or 1 kg bags', { exact: false })).toBeVisible();
  });

  it('leads to the shop and to the origins', async () => {
    await render();

    await expect.element(page.getByRole('link', { name: 'Order coffee beans' })).toHaveAttribute('href', '/shop');
    await expect.element(page.getByRole('link', { name: 'See the origins' })).toHaveAttribute('href', '#origins');
  });

  it('shows the hero photograph with its own alt text and a responsive source set', async () => {
    await render();

    const img = page.getByRole('img', { name: 'Close-up of dark roasted coffee beans with an oily sheen' }).element();
    expect(img.getAttribute('srcset')).toContain('images/landing/photo-f87651573-960.jpg 960w');
    expect(img.getAttribute('fetchpriority')).toBe('high');
  });
});
