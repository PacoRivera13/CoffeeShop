import { signal } from '@angular/core';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatTooltipHarness } from '@angular/material/tooltip/testing';
import { provideRouter, Router } from '@angular/router';
import { page } from 'vitest/browser';
import { AuthService } from '../../core/auth/auth.service';
import { navAudience, navItemsFor } from '../nav-items';
import { AppShellComponent } from './app-shell.component';

type Session = 'anonymous' | 'customer' | 'admin';

function fakeAuth(session: Session) {
  return {
    isAuthenticated: signal(session !== 'anonymous'),
    isAdmin: signal(session === 'admin'),
    email: signal(session === 'anonymous' ? null : `${session}@example.test`),
    logout: vi.fn(),
  };
}

describe('AppShellComponent', () => {
  async function render(session: Session, width: number, cartCount = 0, url = '/') {
    await page.viewport(width, 800);
    const auth = fakeAuth(session);
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), { provide: AuthService, useValue: auth }],
    });
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.componentRef.setInput('cartCount', cartCount);
    fixture.componentRef.setInput('cartTotal', 760);
    fixture.componentRef.setInput('cartCurrency', 'MXN');
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return { fixture, auth };
  }

  it('on compact screens opens a drawer from the menu button', async () => {
    const { fixture } = await render('customer', 360);

    await expect.element(page.getByTestId('inline-nav')).not.toBeInTheDocument();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await fixture.whenStable();

    await expect.element(page.getByRole('link', { name: 'Shop' })).toBeVisible();
  });

  it('closes the drawer when the screen widens to the expanded layout', async () => {
    const { fixture } = await render('customer', 360);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await fixture.whenStable();
    await expect.element(page.getByTestId('drawer-link').first()).toBeVisible();

    await page.viewport(1280, 800);
    await fixture.whenStable();

    await expect.element(page.getByTestId('drawer-link').first()).not.toBeVisible();
    await expect.element(page.getByTestId('inline-nav')).toBeVisible();
  });

  it('on expanded screens shows inline navigation and no menu button', async () => {
    await render('customer', 1280);

    await expect.element(page.getByTestId('inline-nav')).toBeVisible();
    await expect.element(page.getByTestId('menu-button')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('nav-link').first()).toMatchTextContent(/Shop$/);
    await expect.element(page.getByRole('link', { name: 'Orders' })).toBeVisible();
  });

  it('shows sign-in links to anonymous visitors and hides account actions', async () => {
    await render('anonymous', 1280);

    await expect.element(page.getByTestId('nav-link').first()).toMatchTextContent(/Shop$/);
    await expect.element(page.getByRole('link', { name: 'Orders' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
    await expect.element(page.getByRole('link', { name: 'Create account' })).toBeVisible();
    await expect.element(page.getByTestId('logout-button')).not.toBeInTheDocument();
    await expect.element(page.getByTestId('cart-button')).not.toBeInTheDocument();
  });

  it('gives admins an Admin menu on expanded screens', async () => {
    const { fixture } = await render('admin', 1280);
    await fixture.whenStable();

    await page.getByRole('button', { name: 'Admin' }).click();

    await expect.element(page.getByRole('menuitem', { name: 'Prices' })).toHaveAttribute('href', '/admin/prices');
    await expect.element(page.getByRole('menuitem', { name: 'Inventory' })).toBeVisible();
  });

  it('gives admins an Admin section in the drawer on compact screens', async () => {
    const { fixture } = await render('admin', 360);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await fixture.whenStable();

    await expect.element(page.getByTestId('drawer-admin-heading')).toMatchTextContent(/Admin$/);
    const section = page.getByRole('group', { name: 'Admin' });
    await expect.element(section.getByRole('link', { name: 'Prices' })).toHaveAttribute('href', '/admin/prices');
    await expect.element(section.getByRole('link', { name: 'Inventory' })).toHaveAttribute('href', '/admin/inventory');
  });

  it('shows no admin navigation to customers on either layout', async () => {
    for (const width of [360, 1280]) {
      TestBed.resetTestingModule();
      const { fixture } = await render('customer', width);
      if (width === 360) {
        await page.getByRole('button', { name: 'Open navigation' }).click();
        await fixture.whenStable();
      }

      await expect.element(page.getByTestId('admin-menu-button')).not.toBeInTheDocument();
      await expect.element(page.getByTestId('drawer-admin-heading')).not.toBeInTheDocument();
    }
  });

  it('labels the cart with its item count', async () => {
    await render('customer', 1280, 3);

    await expect.element(page.getByTestId('cart-button')).toHaveAccessibleName('Cart, 3 items');
  });

  it('formats large cart counts with the locale number format', async () => {
    await render('customer', 1280, 1200);

    await expect.element(page.getByTestId('cart-button')).toHaveAccessibleName('Cart, 1,200 items');
  });

  it('offers the theme toggle on both layouts and sign out in the toolbar or the drawer', async () => {
    await render('customer', 1280);
    await expect.element(page.getByTestId('theme-toggle')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Sign out' })).toMatchTextContent(/logout\s*Sign out/);

    TestBed.resetTestingModule();
    const { fixture } = await render('customer', 360);
    await expect.element(page.getByTestId('theme-toggle')).toBeVisible();
    await expect.element(page.getByTestId('logout-button')).not.toBeInTheDocument();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await fixture.whenStable();
    await expect.element(page.getByTestId('drawer-logout')).toMatchTextContent(/logout\s*Sign out/);
  });

  it('shows the brand lockup in the toolbar and the drawer', async () => {
    const { fixture } = await render('customer', 360);
    await expect.element(page.getByRole('link', { name: 'Roastery' })).toHaveAttribute('href', '/');

    await page.getByRole('button', { name: 'Open navigation' }).click();
    await fixture.whenStable();
    await expect.element(page.getByTestId('drawer-brand').getByRole('img', { name: 'Roastery' })).toBeVisible();
  });

  it('renders every main link with its NAV_ITEMS icon and label', async () => {
    for (const session of ['anonymous', 'customer'] as const) {
      TestBed.resetTestingModule();
      await render(session, 1280);
      const audience = navAudience(session !== 'anonymous', false);
      const expected = navItemsFor(audience, 'main').filter((item) => item.route !== null);

      const links = page.getByTestId('nav-link');
      expect(links.elements()).toHaveLength(expected.length);
      for (const [index, item] of expected.entries()) {
        const link = links.nth(index);
        await expect.element(link).toHaveAccessibleName(item.label);
        await expect.element(link.getByTestId('nav-icon')).toHaveTextContent(item.icon);
        await expect.element(link.getByTestId('nav-icon')).toHaveAttribute('aria-hidden', 'true');
      }
    }
  });

  it('marks the active route with aria-current and a filled icon', async () => {
    await render('customer', 1280, 0, '/orders');

    const orders = page.getByRole('link', { name: 'Orders' });
    await expect.element(orders).toHaveAttribute('aria-current', 'page');
    expect(getComputedStyle(orders.getByTestId('nav-icon').element()).fontVariationSettings).toContain('FILL');
  });

  it('shows the cart with text on expanded screens and as a named icon with a tooltip on compact ones', async () => {
    await render('customer', 1280, 2);
    await expect.element(page.getByTestId('cart-button')).toMatchTextContent(/shopping_cart\s*Cart/);

    TestBed.resetTestingModule();
    const { fixture } = await render('customer', 360, 2);
    const cart = page.getByTestId('cart-button');
    await expect.element(cart).toHaveAccessibleName('Cart, 2 items');
    const cartTooltip = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatTooltipHarness.with({ selector: '[data-testid="cart-button"]' }),
    );
    await cartTooltip.show();
    expect(await cartTooltip.getTooltipText()).toBe('Cart');
  });

  it('shows the demo footer', async () => {
    await render('anonymous', 360);

    await expect.element(page.getByTestId('site-footer')).toHaveTextContent('Demo store: products and promises are fictional.');
  });

  it('links the cart icon to the cart page', async () => {
    await render('customer', 1280, 2);

    await expect.element(page.getByTestId('cart-button')).toHaveAttribute('href', '/cart');
  });

  it('shows the cart bar on compact screens only, when the cart has items and outside the cart page', async () => {
    const { fixture } = await render('customer', 360, 2);
    await expect.element(page.getByTestId('cart-summary-bar')).toBeVisible();

    await TestBed.inject(Router).navigateByUrl('/cart');
    await fixture.whenStable();
    await expect.element(page.getByTestId('cart-summary-bar')).not.toBeInTheDocument();

    TestBed.resetTestingModule();
    await render('customer', 1280, 2);
    await expect.element(page.getByTestId('cart-summary-bar')).not.toBeInTheDocument();

    TestBed.resetTestingModule();
    await render('customer', 360, 0);
    await expect.element(page.getByTestId('cart-summary-bar')).not.toBeInTheDocument();
  });

  it('signs out and returns to the login page', async () => {
    const { fixture, auth } = await render('customer', 1280);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    await page.getByRole('button', { name: 'Sign out' }).click();
    await fixture.whenStable();

    expect(auth.logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
