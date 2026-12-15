import { expect, test, type Locator, type Page } from '@playwright/test';
import { navAudience, navItemsFor, type NavItem } from '../../src/app/layout/nav-items';
import { priceHistory } from '../../testing/fixtures';
import {
  expectAccessibleInBothSchemes,
  expectMinTouchTarget,
  expectNoHorizontalOverflow,
  mockApi,
  mockCatalog,
  signInAs,
} from '../support/helpers';

/** The element showing a NAV_ITEMS entry on the current layout (drawer already open on mobile). */
function navControl(page: Page, item: NavItem, mobile: boolean): Locator {
  if (item.id === 'theme') return page.getByTestId('theme-toggle');
  if (item.id === 'cart') return page.getByTestId('cart-button');
  if (item.id === 'admin') return mobile ? page.getByTestId('drawer-admin-heading') : page.getByTestId('admin-menu-button');
  const scope = mobile ? page.getByRole('navigation', { name: 'Main menu' }) : page.getByRole('banner');
  return item.route === null
    ? scope.getByRole('button', { name: item.accessibleName, exact: true })
    : scope.getByRole('link', { name: item.accessibleName, exact: true });
}

/** Icon-only on purpose: the theme toggle everywhere and the cart on compact screens (named, with a tooltip). */
function iconOnly(item: NavItem, mobile: boolean): boolean {
  return item.id === 'theme' || (item.id === 'cart' && mobile);
}

async function expectEveryNavItem(page: Page, role: 'guest' | 'customer' | 'admin', mobile: boolean): Promise<void> {
  if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  const items = navItemsFor(role).filter((item) => !(item.section === 'admin' && !mobile));
  for (const item of items) {
    const control = navControl(page, item, mobile);
    await expect(control, item.id).toBeVisible();
    const icon = control.getByTestId('nav-icon');
    await expect(icon, item.id).toHaveAttribute('aria-hidden', 'true');
    if (item.id === 'theme') {
      await expect(icon).toHaveText(/^(dark_mode|light_mode)$/);
      await expect(control).toHaveAccessibleName(/^Switch to (dark|light) theme$/);
    } else {
      await expect(icon, item.id).toHaveText(item.icon);
    }
    if (iconOnly(item, mobile)) {
      await expect(control, item.id).toHaveAttribute('aria-label', /\S/);
      // MatTooltip renders no tooltip role; its trigger class shows the tooltip is attached.
      await expect(control, item.id).toHaveClass(/mat-mdc-tooltip-trigger/);
    } else {
      await expect(control, item.id).toContainText(item.label);
    }
  }
  if (!mobile && role === 'admin') {
    await page.getByTestId('admin-menu-button').click();
    for (const item of navItemsFor('admin', 'admin')) {
      await expect(page.getByRole('menuitem', { name: item.label }).getByTestId('nav-icon')).toHaveText(item.icon);
    }
    await page.keyboard.press('Escape');
  }
}

test.describe('App shell', () => {
  test.beforeEach(async ({ page }) => {
    await signInAs(page, 'Admin');
    await mockCatalog(page);
    await mockApi(page, 'GET', '/skus/11/prices', 200, priceHistory);
    await page.goto('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();
  });

  test('navigation matches the screen size', async ({ page }, testInfo) => {
    if (testInfo.project.name === 'mobile') {
      await expect(page.getByTestId('inline-nav')).toHaveCount(0);
      await page.getByRole('button', { name: 'Open navigation' }).click();

      const admin = page.getByRole('navigation', { name: 'Main menu' }).getByRole('group', { name: 'Admin' });
      await expect(admin.getByRole('link', { name: 'Inventory' })).toBeVisible();
      await admin.getByRole('link', { name: 'Prices' }).click();
      await expect(page).toHaveURL('/admin/prices');
    } else {
      await expect(page.getByRole('button', { name: 'Open navigation' })).toHaveCount(0);
      const nav = page.getByRole('navigation', { name: 'Main', exact: true });
      await expect(nav.getByRole('link', { name: 'Shop' })).toBeVisible();
      await nav.getByRole('button', { name: 'Admin' }).click();
      await expect(page.getByRole('menuitem', { name: 'Inventory' })).toBeVisible();
      await page.getByRole('menuitem', { name: 'Prices' }).click();
      await expect(page).toHaveURL('/admin/prices');
    }
    await expect(page.getByRole('heading', { level: 1, name: 'Prices' })).toBeVisible();
  });

  test('logout and the theme toggle are always reachable', async ({ page }, testInfo) => {
    await expect(page.getByRole('button', { name: /Switch to (light|dark) theme/ })).toBeVisible();
    if (testInfo.project.name === 'mobile') await page.getByRole('button', { name: 'Open navigation' }).click();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL('/login');
  });

  test('shows the brand, every admin nav item with icon and text, and the footer', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    await expect(page.getByRole('link', { name: 'Roastery' })).toBeVisible();
    await expect(page.getByRole('contentinfo')).toHaveText('Demo store: products and promises are fictional.');
    await expect(page).toHaveTitle('Roastery - Shop');

    await expectEveryNavItem(page, navAudience(true, true), mobile);
    if (mobile) await expect(page.getByTestId('drawer-brand').getByRole('img', { name: 'Roastery' })).toBeVisible();
  });

  test('marks the active route by more than color', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    if (mobile) await page.getByRole('button', { name: 'Open navigation' }).click();
    const scope = mobile ? page.getByRole('navigation', { name: 'Main menu' }) : page.getByRole('banner');
    const shop = scope.getByRole('link', { name: 'Shop', exact: true });

    await expect(shop).toHaveAttribute('aria-current', 'page');
    await expect(shop.getByTestId('nav-icon')).toHaveCSS('font-variation-settings', /FILL/);
    await expect(shop).not.toHaveCSS('box-shadow', 'none');
  });

  test('has no serious accessibility violations', async ({ page }, testInfo) => {
    await expectAccessibleInBothSchemes(page, testInfo, page.getByRole('heading', { level: 1, name: 'Shop' }));
  });

  test('touch targets are at least 44x44 on mobile', async ({ page }, testInfo) => {
    const targets = [page.getByRole('button', { name: /Switch to (light|dark) theme/ }), page.getByTestId('cart-button')];
    if (testInfo.project.name === 'mobile') {
      targets.push(page.getByRole('button', { name: 'Open navigation' }));
      await page.getByRole('button', { name: 'Open navigation' }).click();
      const drawer = page.getByRole('navigation', { name: 'Main menu' });
      await expect(drawer.getByRole('link', { name: 'Shop' })).toBeVisible();
      targets.push(
        drawer.getByRole('link', { name: 'Shop' }),
        drawer.getByRole('link', { name: 'Prices' }),
        drawer.getByRole('button', { name: 'Sign out' }),
      );

      for (const target of targets) await expectMinTouchTarget(target);

      await page.keyboard.press('Escape');
      await page.goto('/login');
      await expectMinTouchTarget(page.getByRole('button', { name: 'Sign in' }));
    } else {
      for (const target of targets) await expect(target).toBeVisible();
    }
  });

  test('has no horizontal overflow', async ({ page }) => {
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('App shell for guests', () => {
  test('every guest nav item has an icon and text on both layouts', async ({ page }, testInfo) => {
    await mockCatalog(page);
    await page.goto('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();

    await expectEveryNavItem(page, navAudience(false, false), testInfo.project.name === 'mobile');
  });
});

test.describe('App shell for customers', () => {
  test('shows no admin navigation on either layout', async ({ page }, testInfo) => {
    await signInAs(page, 'Customer');
    await mockCatalog(page);
    await page.goto('/shop');
    await expect(page.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();

    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      const drawer = page.getByRole('navigation', { name: 'Main menu' });
      await expect(drawer.getByRole('link', { name: 'Orders' })).toBeVisible();
      await expect(drawer.getByRole('group', { name: 'Admin' })).toHaveCount(0);
    } else {
      const nav = page.getByRole('navigation', { name: 'Main', exact: true });
      await expect(nav.getByRole('link', { name: 'Orders' })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Admin' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Prices' })).toHaveCount(0);
  });
});
