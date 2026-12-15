import { expect, test } from '@playwright/test';
import { demoProducts } from '../../testing/fixtures';
import {
  expectAccessibleInBothSchemes,
  expectMinTouchTarget,
  expectNoHorizontalOverflow,
  mockApi,
} from '../support/helpers';

test.describe('Landing page', () => {
  test('says what is sold and leads to the shop', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    await expect(page).toHaveTitle('Roastery - Single-origin coffee beans');
    await expect(page.getByRole('heading', { level: 1, name: 'Single-origin coffee beans, by the bag' })).toBeVisible();
    await expect(page.getByTestId('landing-hero').getByText('500 g or 1 kg bags')).toBeVisible();

    await page.getByTestId('primary-action').click();

    await expect(page).toHaveURL('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();
  });

  test('lists the origins from the catalogue with their flags', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    const origins = page.getByRole('list', { name: 'Origins' }).getByRole('listitem');
    await expect(origins).toHaveCount(demoProducts.length);
    const chiapas = origins.filter({ hasText: 'Chiapas Altura' });
    await expect(chiapas).toContainText('Mexico, Chiapas · Medium roast');
    await expect(chiapas.getByTestId('country-flag')).toHaveAttribute('data-code', 'MX');
  });

  test('the origins link scrolls to the list', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    await page.getByRole('link', { name: 'See the origins' }).click();

    await expect(page).toHaveURL('/#origins');
    await expect(page.getByRole('heading', { level: 2, name: 'Coffee origins in stock' })).toBeInViewport();
  });

  test('explains a failed catalogue load and keeps the way to the shop', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 500, { title: 'Server error' });
    await page.goto('/');

    await expect(page.getByTestId('origins-error')).toContainText('The shop lists the same coffees.');
    await expect(page.getByTestId('landing-close').getByRole('link', { name: 'Order coffee beans' })).toBeVisible();
  });

  test('credits every photograph once, in the closing section', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    const credits = page.getByTestId('photo-credits');
    await credits.getByText('Photographs via Wikimedia Commons').click();
    await expect(credits.getByRole('listitem')).toHaveCount(6);
    await expect(credits.getByRole('link', { name: 'CC0' })).toHaveAttribute('href', /creativecommons\.org/);
  });

  test('fits the screen with touch-sized actions', async ({ page }) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    await expectNoHorizontalOverflow(page);
    await expectMinTouchTarget(page.getByTestId('primary-action'));
    await expectMinTouchTarget(page.getByRole('link', { name: 'See the origins' }));
  });

  test('is accessible in both color schemes', async ({ page }, testInfo) => {
    await mockApi(page, 'GET', '/products', 200, demoProducts);
    await page.goto('/');

    await expectAccessibleInBothSchemes(page, testInfo, page.getByRole('list', { name: 'Origins' }));
  });
});
