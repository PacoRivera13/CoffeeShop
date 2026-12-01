import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/auth/auth.service';
import { CartItem, CartService, MAX_QTY } from '../../core/cart/cart.service';
import { CatalogService } from '../../core/catalog/catalog.service';
import { ProductCardComponent } from '../../features/catalog/product-card/product-card.component';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state.component';
import { BrandMarkComponent } from '../../shared/brand-mark/brand-mark.component';
import { ErrorBannerComponent } from '../../shared/error-banner/error-banner.component';
import { QualityPromiseBannerComponent } from '../../shared/quality-promise-banner/quality-promise-banner.component';

@Component({
  selector: 'app-catalog-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BrandMarkComponent,
    EmptyStateComponent,
    ErrorBannerComponent,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    ProductCardComponent,
    QualityPromiseBannerComponent,
  ],
  template: `
    <section class="hero" aria-labelledby="catalog-title">
      <app-brand-mark class="hero-mark" />
      <h1 id="catalog-title">Shop</h1>
      <p class="tagline">Single-origin beans, roasted in small batches and sold by the gram.</p>
      <app-quality-promise-banner class="promise" variant="hero" />
    </section>
    <app-error-banner [error]="products.error() ?? null" />
    @if (products.isLoading()) {
      <div class="loading"><mat-spinner diameter="40" aria-label="Loading products" /></div>
    } @else if (products.hasValue()) {
      @if (products.value().length === 0) {
        <app-empty-state icon="coffee" title="No coffee yet" message="New roasts will appear here soon." />
      } @else {
        <ul class="grid" aria-label="Products">
          @for (product of products.value(); track product.id) {
            <li><app-product-card [product]="product" [asOf]="asOf()" [canBuy]="auth.isAuthenticated()" (added)="addToCart($event)" /></li>
          }
        </ul>
      }
    }
  `,
  styles: `
    .hero {
      display: grid;
      gap: 8px;
      margin-bottom: 24px;
      padding: 24px;
      border-radius: 24px;
      background: var(--mat-sys-primary-container);
      color: var(--mat-sys-on-primary-container);
      overflow-wrap: anywhere;
    }
    h1 {
      margin: 0;
      font: var(--mat-sys-display-small);
      font-family: var(--mat-sys-headline-medium-font);
      color: inherit;
    }
    .hero-mark {
      --brand-mark-size: 48px;
    }
    .promise {
      margin-top: 8px;
    }
    .tagline {
      margin: 0;
      font: var(--mat-sys-body-large);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .loading {
      display: flex;
      justify-content: center;
      padding: 32px;
    }
  `,
})
export class CatalogPageComponent {
  protected readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly catalog = inject(CatalogService);

  /** Optional ?asOf= query parameter: shows prices as of that instant. */
  readonly asOf = input<string | undefined>(undefined);

  protected readonly products = rxResource({ stream: () => this.catalog.products() });

  protected addToCart(item: CartItem): void {
    const cartCurrency = this.cart.currencyConflict(item);
    if (cartCurrency !== null) {
      this.snackBar.open(
        `${item.name} is priced in ${item.currency} but your cart is in ${cartCurrency}. Check out or empty the cart first.`,
        undefined,
        { duration: 5000 },
      );
      return;
    }
    const undo = this.cart.add(item);
    if (undo === null) {
      this.snackBar.open(`${item.name} is already at the maximum of ${MAX_QTY} in your cart`, undefined, {
        duration: 5000,
      });
      return;
    }
    this.snackBar
      .open(`${item.name} added to cart`, 'Undo', { duration: 5000 })
      .onAction()
      .subscribe(() => undo());
  }
}
