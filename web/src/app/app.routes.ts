import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    // Public landing page: what the shop sells, its origins (live from GET /products) and the way to the shop.
    title: 'Single-origin coffee beans',
    loadComponent: () => import('./pages/landing/landing-page.component').then((m) => m.LandingPageComponent),
  },
  {
    path: 'shop',
    // Public: GET /products is anonymous; buying (cart, orders) still requires signing in.
    title: 'Shop',
    loadComponent: () => import('./pages/catalog/catalog-page.component').then((m) => m.CatalogPageComponent),
  },
  {
    path: 'cart',
    canActivate: [authGuard],
    title: 'Cart',
    loadComponent: () => import('./pages/cart/cart-page.component').then((m) => m.CartPageComponent),
  },
  {
    path: 'orders',
    canActivate: [authGuard],
    title: 'Orders',
    loadComponent: () => import('./pages/orders/orders-page.component').then((m) => m.OrdersPageComponent),
  },
  {
    path: 'orders/:id',
    canActivate: [authGuard],
    title: 'Order',
    loadComponent: () =>
      import('./pages/order-detail/order-detail-page.component').then((m) => m.OrderDetailPageComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    canActivateChild: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'prices' },
      {
        path: 'prices',
        title: 'Prices',
        loadComponent: () =>
          import('./pages/admin-prices/admin-prices-page.component').then((m) => m.AdminPricesPageComponent),
      },
      {
        path: 'inventory',
        title: 'Inventory',
        loadComponent: () =>
          import('./pages/admin-inventory/admin-inventory-page.component').then((m) => m.AdminInventoryPageComponent),
      },
    ],
  },
  {
    path: 'login',
    title: 'Sign in',
    loadComponent: () => import('./pages/login/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    title: 'Create account',
    loadComponent: () => import('./pages/register/register-page.component').then((m) => m.RegisterPageComponent),
  },
  { path: '**', redirectTo: '' },
];
