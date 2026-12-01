import { BreakpointObserver } from '@angular/cdk/layout';
import { formatNumber } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, LOCALE_ID, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { breakpointQueries } from '../../core/layout/breakpoints';
import { BrandMarkComponent } from '../../shared/brand-mark/brand-mark.component';
import { ThemeToggleComponent } from '../../shared/theme-toggle/theme-toggle.component';
import { AdminMenuComponent } from '../admin-menu/admin-menu.component';
import { CartSummaryBarComponent } from '../cart-summary-bar/cart-summary-bar.component';
import { navAudience, navItem, navItemsFor } from '../nav-items';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdminMenuComponent,
    BrandMarkComponent,
    CartSummaryBarComponent,
    MatBadgeModule,
    MatButtonModule,
    MatIconModule,
    MatSidenavModule,
    MatToolbarModule,
    MatTooltipModule,
    RouterLink,
    RouterLinkActive,
    ThemeToggleComponent,
  ],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Items in the cart, shown on the toolbar badge. */
  readonly cartCount = input(0);
  /** Estimated cart total and its currency, shown on the compact cart bar. */
  readonly cartTotal = input(0);
  readonly cartCurrency = input<string | null>(null);

  protected readonly compact = toSignal(
    inject(BreakpointObserver)
      .observe(breakpointQueries().compact)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  private readonly drawer = viewChild<MatSidenav>('drawer');

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Compact screens show the cart as a bottom bar, except on the cart page itself. */
  protected readonly showCartBar = computed(
    () =>
      this.compact() && this.auth.isAuthenticated() && this.cartCount() > 0 && !this.url().startsWith('/cart'),
  );

  constructor() {
    // The drawer only exists for compact screens: close it when the layout widens, or it would cover the page.
    effect(() => {
      if (!this.compact()) void this.drawer()?.close();
    });
  }

  private readonly audience = computed(() => navAudience(this.auth.isAuthenticated(), this.auth.isAdmin()));

  /** Main links (the Admin entry is rendered as a menu or a drawer heading, not a link). */
  protected readonly links = computed(() => navItemsFor(this.audience(), 'main').filter((item) => item.route !== null));
  protected readonly adminRoot = computed(() => navItemsFor(this.audience(), 'main').find((item) => item.id === 'admin'));
  /** Admin pages: a menu on expanded screens, a drawer section on compact ones; nothing for customers. */
  protected readonly adminLinks = computed(() => navItemsFor(this.audience(), 'admin'));
  protected readonly onAdminPage = computed(() => this.url().startsWith('/admin'));

  protected readonly cart = navItem('cart');
  protected readonly logoutItem = navItem('logout');

  private readonly locale = inject(LOCALE_ID);

  /** One complete sentence per plural form; the count goes through the locale's number format. */
  protected readonly cartLabel = computed(() =>
    this.cartCount() === 1 ? 'Cart, 1 item' : `Cart, ${formatNumber(this.cartCount(), this.locale)} items`,
  );

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
