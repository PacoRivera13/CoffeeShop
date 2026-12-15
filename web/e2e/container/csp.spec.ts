import { expect, test, type Page } from '@playwright/test';
import {
  currencies,
  inventory,
  inventorySummary,
  movement,
  movementPage,
  order,
  orderPage,
  priceHistory,
  type Role,
} from '../../testing/fixtures';
import { cartLine, mockApi, mockCatalog, seedCart, signInAs } from '../support/helpers';

/**
 * Runs against the built web image (http://localhost:8080 by default, or E2E_BASE_URL) with the API mocked, because
 * only nginx sends the Content-Security-Policy. Run with `npm run e2e:container`.
 */

const pages: { path: string; role?: Role; heading: string }[] = [
  { path: '/', heading: 'Single-origin coffee beans, by the bag' },
  { path: '/shop', heading: 'Shop' },
  { path: '/login', heading: 'Sign in' },
  { path: '/register', heading: 'Create account' },
  { path: '/cart', role: 'Customer', heading: 'Cart' },
  { path: '/orders', role: 'Customer', heading: 'Orders' },
  { path: '/orders/1', role: 'Customer', heading: 'Order' },
  { path: '/admin/prices', role: 'Admin', heading: 'Prices' },
  { path: '/admin/inventory', role: 'Admin', heading: 'Inventory' },
];

/** Collects violations (the DOM event, and the console as a second source) from the first byte of every document. */
async function collectViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction('reportCspViolation', (violation: string) => violations.push(violation));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportCspViolation(v: string): void }).reportCspViolation(
        `${e.effectiveDirective} blocked ${e.blockedURI || 'inline'}`,
      ),
    );
  });
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  return violations;
}

/** Returns the API calls no mock answered: each one would leave its page in an error state, so tests expect none. */
async function mockEverything(page: Page): Promise<string[]> {
  const unmocked: string[] = [];
  await page.route('**/api/**', (route) => {
    unmocked.push(`${route.request().method()} ${route.request().url()}`);
    return route.fulfill({ status: 404, contentType: 'application/problem+json', body: '{}' });
  });
  await mockCatalog(page);
  await mockApi(page, 'GET', '/orders/1', 200, order({ id: 1 }));
  await mockApi(page, 'GET', '/orders?*', 200, orderPage([order({ id: 1 })]));
  await mockApi(page, 'GET', '/skus/*/prices*', 200, priceHistory);
  await mockApi(page, 'GET', '/pricing/currencies', 200, currencies);
  await mockApi(page, 'GET', '/admin/inventory', 200, inventory);
  await mockApi(page, 'GET', '/admin/inventory/summary', 200, inventorySummary);
  await mockApi(page, 'GET', '/admin/inventory/*/movements*', 200, movementPage([movement()]));
  return unmocked;
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const { path, role, heading } of pages) {
    test(`${path} loads without CSP violations (${colorScheme})`, async ({ page }) => {
      const violations = await collectViolations(page);
      const failures: string[] = [];
      page.on('requestfailed', (r) => failures.push(r.url()));
      await page.emulateMedia({ colorScheme });
      const unmocked = await mockEverything(page);
      if (role) await signInAs(page, role);
      if (path === '/cart') await seedCart(page, [cartLine(11, 1)]);

      const response = await page.goto(path);

      expect(response!.headers()['content-security-policy']).toContain("default-src 'self'");
      await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: heading })).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => document.fonts.check('16px Inter') && document.fonts.size > 0)).toBe(true);
      expect(unmocked).toEqual([]);
      expect(failures).toEqual([]);
      expect(violations).toEqual([]);
    });
  }
}

test('overlays and the saved theme work under the CSP', async ({ page }) => {
  const violations = await collectViolations(page);
  await mockEverything(page);
  await signInAs(page, 'Admin');
  await page.addInitScript(() => localStorage.setItem('roastery.theme', 'dark'));

  await page.goto('/admin/prices');
  expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe('dark');
  await page.getByRole('combobox', { name: 'Currency' }).click();
  await expect(page.getByRole('option', { name: 'USD - US Dollar' })).toBeVisible();

  expect(violations).toEqual([]);
});

test('the CSP is enforced: an injected inline script is blocked and reported', async ({ page }) => {
  const violations = await collectViolations(page);
  await mockEverything(page);
  await page.goto('/');

  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'window.injected = true';
    document.head.append(script);
  });

  await expect.poll(() => violations.some((v) => v.startsWith('script-src-elem blocked'))).toBe(true);
  expect(await page.evaluate(() => 'injected' in window)).toBe(false);
});

test('headers and caching', async ({ request }) => {
  const shell = await request.get('/orders/1');
  const html = await shell.text();
  const hashed = html.match(/main-[\w-]{8}\.js/)![0];

  for (const path of ['/', '/orders/1', `/${hashed}`, '/favicon.svg', '/flags/MX.svg', '/theme-init.js', '/missing.js']) {
    const headers = (await request.get(path)).headers();
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy'], path).not.toContain('unsafe-eval');
    expect(headers['server'], path).toBe('nginx');
  }

  expect((await request.get(`/${hashed}`)).headers()['cache-control']).toBe('public, max-age=31536000, immutable');
  for (const path of ['/', '/orders/1', '/index.html', '/favicon.svg', '/flags/MX.svg', '/theme-init.js'])
    expect((await request.get(path)).headers()['cache-control'], path).toBe('no-cache');

  const missing = await request.get('/chunk-AAAAAAAA.js');
  expect(missing.status()).toBe(404);
  expect(missing.headers()['cache-control']).toBeUndefined();
});
