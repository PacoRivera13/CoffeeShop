import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MatButtonToggleHarness } from '@angular/material/button-toggle/testing';
import { page } from 'vitest/browser';
import { price, products } from '../../../../../testing/fixtures';
import { ProductCardComponent } from './product-card.component';

describe('ProductCardComponent', () => {
  let http: HttpTestingController;

  async function render(asOf?: string, canBuy?: boolean, url = '/') {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: '**', children: [] }])],
    });
    await TestBed.inject(Router).navigateByUrl(url);
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentRef.setInput('product', products[0]);
    if (asOf) fixture.componentRef.setInput('asOf', asOf);
    if (canBuy !== undefined) fixture.componentRef.setInput('canBuy', canBuy);
    const added = vi.fn();
    fixture.componentInstance.added.subscribe(added);
    await fixture.whenStable();
    return { fixture, added, loader: TestbedHarnessEnvironment.loader(fixture) };
  }

  const priceRequest = (skuId: number) => http.expectOne((r) => r.url.endsWith(`/skus/${skuId}/price`));

  afterEach(() => http.verify());

  it('asks anonymous visitors to sign in instead of offering Add to cart', async () => {
    await render(undefined, false);
    priceRequest(11).flush(price(11, 300));

    const signIn = page.getByRole('link', { name: 'Sign in to buy' });
    await expect.element(signIn).toHaveAttribute('href', '/login?returnUrl=%2F');
    await expect.element(page.getByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument();
    await expect.element(page.getByTestId('price')).toMatchTextContent(/300\.00/);
  });

  it('brings anonymous visitors back to the same catalogue view after signing in', async () => {
    await render('2027-01-01T00:00:00Z', false, '/?asOf=2027-01-01T00:00:00Z');
    http.expectOne((r) => r.url.endsWith('/skus/11/price')).flush(price(11, 345));

    await expect
      .element(page.getByRole('link', { name: 'Sign in to buy' }))
      .toHaveAttribute('href', '/login?returnUrl=%2F%3FasOf%3D2027-01-01T00:00:00Z');
  });

  it('shows the origin flag, the country name once and the quality badge', async () => {
    await render();
    priceRequest(11).flush(price(11, 300));

    // The visible name carries the country, so the flag beside it is decorative and the name is announced once.
    await expect.element(page.getByTestId('country-flag')).toHaveAttribute('data-code', 'ET');
    await expect.element(page.getByTestId('country-flag')).toHaveAttribute('aria-hidden', 'true');
    await expect.element(page.getByTestId('product-country')).toHaveTextContent('Ethiopia');
    await expect.element(page.getByTestId('quality-badge')).toMatchTextContent(/Roastery Quality Promise$/);
  });

  it('shows a globe and no country name when the origin country is unknown', async () => {
    const { fixture } = await render();
    priceRequest(11).flush(price(11, 300));

    fixture.componentRef.setInput('product', { ...products[0], originCountryCode: null });
    await fixture.whenStable();

    await expect.element(page.getByRole('img', { name: 'Unknown origin' })).toBeVisible();
    await expect.element(page.getByTestId('product-country')).not.toBeInTheDocument();
  });

  it('shows the product, a loading placeholder, then the price of the first SKU', async () => {
    const { fixture } = await render();

    await expect.element(page.getByRole('heading', { name: 'Ethiopia Yirgacheffe' })).toBeVisible();
    await expect.element(page.getByTestId('product-origin')).toHaveTextContent('Ethiopia');
    await expect.element(page.getByTestId('roast-chip')).toMatchTextContent(/Light roast/);
    await expect.element(page.getByTestId('price-loading')).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled();

    priceRequest(11).flush(price(11, 300));
    await fixture.whenStable();

    await expect.element(page.getByTestId('price')).toMatchTextContent(/300\.00/);
    await expect.element(page.getByRole('button', { name: 'Add to cart' })).toBeEnabled();
  });

  it('asks for prices as of the given instant', async () => {
    await render('2026-12-01T00:00:00Z');

    expect(priceRequest(11).request.params.get('asOf')).toBe('2026-12-01T00:00:00Z');
  });

  it('refreshes the price when the SKU changes and drops the stale request', async () => {
    const { fixture, loader } = await render();
    const first = priceRequest(11);

    await (await loader.getHarness(MatButtonToggleHarness.with({ text: '1000 g' }))).check();
    await fixture.whenStable();

    expect(first.cancelled).toBe(true);
    priceRequest(12).flush(price(12, 560));
    await fixture.whenStable();

    await expect.element(page.getByTestId('price')).toMatchTextContent(/560\.00/);
  });

  it('keeps the button disabled when the SKU has no price', async () => {
    const { fixture } = await render();

    priceRequest(11).flush({ title: 'No effective price' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    await expect.element(page.getByTestId('price-unavailable')).toMatchTextContent(/Price unavailable/);
    await expect.element(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });

  it('shows no SKU hint for a product without SKUs', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProductCardComponent);
    fixture.componentRef.setInput('product', { ...products[0], skus: [] });
    await fixture.whenStable();

    await expect.element(page.getByTestId('sku-picker-empty')).toBeVisible();
    await expect.element(page.getByTestId('price-none')).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });

  it('emits the chosen SKU with its price', async () => {
    const { fixture, added } = await render();
    priceRequest(11).flush(price(11, 300));
    await fixture.whenStable();

    await page.getByRole('button', { name: 'Add to cart' }).click();

    expect(added).toHaveBeenCalledExactlyOnceWith({
      skuId: 11,
      productId: 1,
      name: 'Ethiopia Yirgacheffe',
      roast: 'Light',
      grind: 'WholeBean',
      sizeG: 500,
      unitPrice: 300,
      currency: 'MXN',
    });
  });
});
