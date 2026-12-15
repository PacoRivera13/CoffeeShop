import { expect, test } from '@playwright/test';
import { demoProducts } from '../../testing/fixtures';
import {
  cartLine,
  expectAccessibleInBothSchemes,
  expectMinTouchTarget,
  expectNoHorizontalOverflow,
  mockApi,
  mockCatalog,
  seedCart,
  signInAs,
} from '../support/helpers';

test.describe('Catalog page', () => {
  test('anonymous visitors browse prices and are asked to sign in to buy', async ({ page }) => {
    await mockCatalog(page);
    await page.goto('/shop');

    await expect(page).toHaveURL('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();
    const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
    await expect(ethiopia.getByTestId('price')).toContainText('300.00');
    await expect(ethiopia.getByRole('button', { name: 'Add to cart' })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await ethiopia.getByRole('link', { name: 'Sign in to buy' }).click();

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fshop$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('the cart still requires signing in', async ({ page }) => {
    await page.goto('/cart');

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fcart$/);
  });

  test.describe('signed in', () => {
    test.beforeEach(async ({ page }) => {
      await signInAs(page, 'Customer');
    });

    test('lists the products with the price of their first SKU', async ({ page }) => {
      await mockCatalog(page);
      await page.goto('/shop');

      await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');
      await expect(ethiopia.getByTestId('roast-chip')).toContainText('Light roast');
      await expect(page.getByRole('article', { name: 'Colombia Huila' }).getByTestId('price')).toContainText('160.00');
    });

    test('shows prices as of the asOf query parameter', async ({ page }) => {
      const asOfSeen: (string | null)[] = [];
      await mockCatalog(page, undefined, (skuId, asOf) => {
        asOfSeen.push(asOf);
        return asOf === '2027-01-01T00:00:00Z' ? 345 : 300;
      });
      await page.goto('/shop?asOf=2027-01-01T00:00:00Z');

      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('345.00');
      expect(asOfSeen).toContain('2027-01-01T00:00:00Z');
    });

    test('choosing another SKU updates the price', async ({ page }) => {
      await mockCatalog(page);
      await page.goto('/shop');
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');

      await ethiopia.getByRole('radio', { name: '1000 g' }).click();

      await expect(ethiopia.getByTestId('price')).toContainText('560.00');
    });

    test('a SKU without a price cannot be added', async ({ page }) => {
      await mockCatalog(page, { 11: 300, 12: 560, 13: 310 });
      await page.goto('/shop');

      const colombia = page.getByRole('article', { name: 'Colombia Huila' });
      await expect(colombia.getByTestId('price-unavailable')).toBeVisible();
      await expect(colombia.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
    });

    test('adding to the cart confirms with an undoable snackbar and updates the cart', async ({ page }, testInfo) => {
      await mockCatalog(page);
      await page.goto('/shop');
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');

      await ethiopia.getByRole('button', { name: 'Add to cart' }).click();

      await expect(page.getByText('Ethiopia Yirgacheffe added to cart')).toBeVisible();
      if (testInfo.project.name === 'mobile') {
        const bar = page.getByTestId('cart-summary-bar');
        await expect(bar).toBeVisible();
        await expect(bar).toContainText('1 item');
        await expect(bar).toContainText('300.00');
      } else {
        await expect(page.getByRole('link', { name: 'Cart, 1 item' })).toBeVisible();
        await expect(page.getByTestId('cart-summary-bar')).toHaveCount(0);
      }

      await page.getByRole('button', { name: 'Undo' }).click();

      await expect(page.getByRole('link', { name: 'Cart, 0 items' })).toBeVisible();
      await expect(page.getByTestId('cart-summary-bar')).toHaveCount(0);
    });

    test('the hero shows the brand and the quality promise', async ({ page }) => {
      await mockCatalog(page);
      await page.goto('/shop');

      const hero = page.getByRole('region', { name: 'Shop' });
      await expect(hero.getByRole('img', { name: 'Roastery' })).toBeVisible();
      await expect(hero.getByRole('note', { name: 'Roastery Quality Promise' })).toContainText(
        'Small-batch roasted. Quality-checked before it ships.',
      );
      await expect(page).toHaveTitle('Roastery - Shop');
    });

    test('every demo product shows its SVG origin flag, country name and the quality badge', async ({ page }) => {
      await mockCatalog(page, {}, () => 200);
      await mockApi(page, 'GET', '/products', 200, demoProducts);
      await page.goto('/shop');

      const expected: Record<string, [string, string]> = {
        'Chiapas Altura': ['MX', 'Mexico'],
        'Veracruz Pluma': ['MX', 'Mexico'],
        'Oaxaca Pluma Hidalgo': ['MX', 'Mexico'],
        Huehuetenango: ['GT', 'Guatemala'],
        Yirgacheffe: ['ET', 'Ethiopia'],
        Cerrado: ['BR', 'Brazil'],
      };
      for (const [name, [code, country]] of Object.entries(expected)) {
        const card = page.getByRole('article', { name, exact: true });
        // The visible country name carries the label, so the flag beside it is decorative.
        const flag = card.getByTestId('country-flag');
        await expect(flag).toHaveAttribute('data-code', code);
        await expect(flag).toHaveAttribute('aria-hidden', 'true');
        const image = card.getByTestId('flag-image');
        await expect(image).toHaveAttribute('src', `flags/${code}.svg`);
        await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
        await expect(card.getByTestId('product-country')).toHaveText(country);
        await expect(card.getByTestId('quality-badge')).toContainText('Roastery Quality Promise');
      }
      await expectNoHorizontalOverflow(page);
    });

    test('an item in another currency than the cart is not added', async ({ page }) => {
      await seedCart(page, [{ ...cartLine(21, 1), currency: 'USD' }]);
      await mockCatalog(page);
      await page.goto('/shop');
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');

      await ethiopia.getByRole('button', { name: 'Add to cart' }).click();

      await expect(
        page.getByText('Ethiopia Yirgacheffe is priced in MXN but your cart is in USD. Check out or empty the cart first.'),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
    });

    test('a SKU already at 50 units is not added again', async ({ page }) => {
      await seedCart(page, [cartLine(11, 50)]);
      await mockCatalog(page);
      await page.goto('/shop');
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');

      await ethiopia.getByRole('button', { name: 'Add to cart' }).click();

      await expect(page.getByText('Ethiopia Yirgacheffe is already at the maximum of 50 in your cart')).toBeVisible();
      await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0);
    });

    test('SKU options are at least 44px tall on mobile', async ({ page }, testInfo) => {
      await mockCatalog(page);
      await page.goto('/shop');
      const ethiopia = page.getByRole('article', { name: 'Ethiopia Yirgacheffe' });
      await expect(ethiopia.getByTestId('price')).toContainText('300.00');

      const option = ethiopia.getByRole('radio', { name: '1000 g' });
      if (testInfo.project.name === 'mobile') {
        await expectMinTouchTarget(option);
      } else {
        await expect(option).toBeVisible();
      }
    });

    test('has no horizontal overflow', async ({ page }) => {
      await mockCatalog(page);
      await page.goto('/shop');

      await expect(page.getByRole('article', { name: 'Ethiopia Yirgacheffe' }).getByTestId('price')).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });

    test('has no serious accessibility violations', async ({ page }, testInfo) => {
      await mockCatalog(page);
      await page.goto('/shop');

      await expectAccessibleInBothSchemes(
        page,
        testInfo,
        page.getByRole('article', { name: 'Colombia Huila' }).getByTestId('price'),
      );
    });
  });
});
