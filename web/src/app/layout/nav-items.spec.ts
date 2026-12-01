import { NAV_ITEMS, navAudience, navItem, navItemsFor } from './nav-items';

describe('NAV_ITEMS', () => {
  it('gives every item an icon, a visible label and an accessible name', () => {
    for (const item of NAV_ITEMS) {
      expect(item.icon, item.id).toMatch(/^[a-z0-9_]+$/);
      expect(item.label.trim(), item.id).not.toBe('');
      expect(item.accessibleName.trim(), item.id).not.toBe('');
      expect(item.roles.length, item.id).toBeGreaterThan(0);
    }
  });

  it('uses the agreed icons', () => {
    expect(Object.fromEntries(NAV_ITEMS.map((item) => [item.id, item.icon]))).toEqual({
      shop: 'storefront',
      cart: 'shopping_cart',
      orders: 'receipt_long',
      admin: 'admin_panel_settings',
      prices: 'sell',
      inventory: 'inventory_2',
      login: 'login',
      register: 'person_add',
      logout: 'logout',
      theme: 'dark_mode',
    });
    expect(navItem('theme').alternate?.icon).toBe('light_mode');
  });

  it('has unique ids and routes', () => {
    const routes = NAV_ITEMS.flatMap((item) => (item.route === null ? [] : [item.route]));
    expect(new Set(NAV_ITEMS.map((item) => item.id)).size).toBe(NAV_ITEMS.length);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it('shows each audience only its items', () => {
    const ids = (audience: Parameters<typeof navItemsFor>[0]) => navItemsFor(audience).map((item) => item.id);

    expect(ids('guest')).toEqual(['shop', 'login', 'register', 'theme']);
    expect(ids('customer')).toEqual(['shop', 'orders', 'cart', 'theme', 'logout']);
    expect(ids('admin')).toEqual(['shop', 'orders', 'admin', 'prices', 'inventory', 'cart', 'theme', 'logout']);
    expect(navItemsFor('admin', 'admin').map((item) => item.id)).toEqual(['prices', 'inventory']);
  });

  it('derives the audience from the session', () => {
    expect(navAudience(false, false)).toBe('guest');
    expect(navAudience(true, false)).toBe('customer');
    expect(navAudience(true, true)).toBe('admin');
  });
});
