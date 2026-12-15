/**
 * The only definition of the app's navigation: the toolbar, the drawer, the admin menu, the theme toggle and the
 * tests all read it, so an item's icon, label and audience change in one place.
 */
export type NavAudience = 'guest' | 'customer' | 'admin';

export type NavItemId =
  | 'shop'
  | 'orders'
  | 'login'
  | 'register'
  | 'admin'
  | 'prices'
  | 'inventory'
  | 'cart'
  | 'theme'
  | 'logout';

/** Where an item lives: the main links, the admin section (menu or drawer group) or the toolbar actions. */
export type NavSection = 'main' | 'admin' | 'toolbar';

export interface NavPresentation {
  /** Material Symbols ligature; always decorative next to the label or accessible name. */
  readonly icon: string;
  /** Visible text. */
  readonly label: string;
  /** Name for assistive technology when only the icon is shown. */
  readonly accessibleName: string;
}

export interface NavItem extends NavPresentation {
  readonly id: NavItemId;
  /** Router path, or null for an action (theme, sign out) or a section header (admin). */
  readonly route: string | null;
  readonly roles: readonly NavAudience[];
  readonly section: NavSection;
  /** The second state of a toggle (theme: shown while the dark scheme is active). */
  readonly alternate?: NavPresentation;
}

const EVERYONE: readonly NavAudience[] = ['guest', 'customer', 'admin'];
const SIGNED_IN: readonly NavAudience[] = ['customer', 'admin'];

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'shop', icon: 'storefront', label: 'Shop', accessibleName: 'Shop', route: '/shop', roles: EVERYONE, section: 'main' },
  {
    id: 'orders',
    icon: 'receipt_long',
    label: 'Orders',
    accessibleName: 'Orders',
    route: '/orders',
    roles: SIGNED_IN,
    section: 'main',
  },
  {
    id: 'login',
    icon: 'login',
    label: 'Sign in',
    accessibleName: 'Sign in',
    route: '/login',
    roles: ['guest'],
    section: 'main',
  },
  {
    id: 'register',
    icon: 'person_add',
    label: 'Create account',
    accessibleName: 'Create account',
    route: '/register',
    roles: ['guest'],
    section: 'main',
  },
  {
    id: 'admin',
    icon: 'admin_panel_settings',
    label: 'Admin',
    accessibleName: 'Admin',
    route: null,
    roles: ['admin'],
    section: 'main',
  },
  {
    id: 'prices',
    icon: 'sell',
    label: 'Prices',
    accessibleName: 'Prices',
    route: '/admin/prices',
    roles: ['admin'],
    section: 'admin',
  },
  {
    id: 'inventory',
    icon: 'inventory_2',
    label: 'Inventory',
    accessibleName: 'Inventory',
    route: '/admin/inventory',
    roles: ['admin'],
    section: 'admin',
  },
  {
    id: 'cart',
    icon: 'shopping_cart',
    label: 'Cart',
    accessibleName: 'Cart',
    route: '/cart',
    roles: SIGNED_IN,
    section: 'toolbar',
  },
  {
    id: 'theme',
    icon: 'dark_mode',
    label: 'Dark theme',
    accessibleName: 'Switch to dark theme',
    route: null,
    roles: EVERYONE,
    section: 'toolbar',
    alternate: { icon: 'light_mode', label: 'Light theme', accessibleName: 'Switch to light theme' },
  },
  {
    id: 'logout',
    icon: 'logout',
    label: 'Sign out',
    accessibleName: 'Sign out',
    route: null,
    roles: SIGNED_IN,
    section: 'toolbar',
  },
];

export function navAudience(isAuthenticated: boolean, isAdmin: boolean): NavAudience {
  return isAdmin ? 'admin' : isAuthenticated ? 'customer' : 'guest';
}

/** The items the audience may see, in NAV_ITEMS order, optionally limited to one section. */
export function navItemsFor(audience: NavAudience, section?: NavSection): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(audience) && (section === undefined || item.section === section));
}

export function navItem(id: NavItemId): NavItem {
  return NAV_ITEMS.find((item) => item.id === id)!;
}
