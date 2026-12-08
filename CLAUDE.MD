# CoffeeShop: baseline .NET + Angular
Code in English. Answers in English, brief.

## Stack
.NET (latest LTS), ASP.NET Core minimal APIs, EF Core + SQL Server, xUnit,
Angular (latest stable, standalone + signals), Docker Compose, MinIO (S3-compatible).

## Structure
/src/Domain /src/Application /src/Infrastructure /src/Api
/tests/*.Tests  /web (Angular)  /docker-compose.yml  /openapi.json

## Domain
Product(name, origin, origin_country_code?: ISO 3166-1 alpha-2, roast) -> Sku(grind: WholeBean|Ground, size_g: 500|1000)
EffectivePrice(sku_id, amount, currency, effective_from)  // INSERT only
Customer, Order(status), OrderLine(unit_price_snapshot, price_id), Inventory(product_id, stock_g)
InventoryMovement(product_id, delta_g, reason: Reserve|Release|Restock, order_id?, created_at)  // INSERT only; stock_g = sum of delta_g
Order.idempotency_key: same Idempotency-Key from the same customer -> original order (200), without reserving stock or writing to the outbox

## Rules
- Current price(sku, asOf) = the row with the greatest effective_from <= asOf. UNIQUE(sku_id, effective_from).
- OrderLine freezes the price when the order is created.
- Inventory in grams per product; each line deducts size_g * qty.
- Transactional outbox; idempotent consumers. Bus behind IMessageBus.
- Storage behind IFileStorage (MinIO now, S3 later).
- Roles: Admin and Customer; AdminOnly policy (Admin role) on the admin endpoints.
- Prices are INSERT only, no PUT or DELETE: duplicate (sku_id, effective_from) -> 409 from the unique index; effective_from before today (UTC) -> 422.
- Currencies: Pricing__DefaultCurrency must be in Pricing__AllowedCurrencies (startup fails otherwise); POST /prices with another currency -> 422; no conversion, so a mixed-currency checkout -> 422. GET /pricing/currencies is anonymous.
- Price history status (Current | Scheduled | Superseded) uses the injected TimeProvider, so the dev clock applies.
- Stock status: 0 g OutOfStock, <= Inventory__CriticalStockG Critical, <= Inventory__LowStockG Low, else Healthy; GET /admin/inventory/summary counts them.
- Integration tests with Testcontainers (SQL Server, MinIO; Docker required) and a single shared fixture.
- At-least-once outbox: each message is written in the same transaction as the state change and may be delivered more than once.
- Handlers are idempotent via ProcessedMessage (MessageId, HandlerName), inserted in the same transaction as their database side effects.
- The outbox dispatcher can be hosted separately: Outbox__Enabled=false removes it from the API.
- Handlers with external I/O (e.g. uploads) run outside a transaction (IRunsOutsideTransaction) and are idempotent through a deterministic key + unique constraint.
- All file access goes through IFileStorage; object keys are deterministic (invoices/{orderId}.pdf) and invoice generation is idempotent.
- Download URLs are presigned and short-lived (5 minutes) and are signed for the public endpoint; API responses never expose the bucket, storage key fields or the internal storage endpoint.
- Every "now" comes from the injected TimeProvider (a test fails on DateTime/DateTimeOffset.Now|UtcNow in src). Dev__ClockOffsetDays shifts it in Development only (startup fails elsewhere); JWT issuing, presigned URLs and log timestamps use the keyed real clock (Clocks.Real).
- Every request gets an X-Correlation-Id (echoed when safe, otherwise generated) that scopes all its log lines; /health never exposes configuration.
- Demo seed is opt-in (Seed__Demo=true) and allowed only in Development or Demo: any other environment fails startup. It writes through the domain entities and application services (restocks, real order flow), is idempotent (skips when "Chiapas Altura" exists) and never replaces test data: the migration seed and test fixtures stay separate.
- The Demo environment is production-like (no Swagger, developer pages or dev clock) with the demo seed allowed; docker-compose.demo.yml runs the api in it.
- The outbox worker runs as a separate compose service (same image, Outbox__Enabled=true; the api runs with it false) and can be scaled.
- Container images run as non-root (API and migrate `$APP_UID`, web uid 101).
- Migrations outside Development are applied only through the migration bundle (the `migrate` image); the API never migrates (a test fails on Migrate/EnsureCreated calls in src).
- No secrets in images, build args or logs; configuration arrives at run time.
- CI (`.github/workflows/ci.yml`) never publishes images or deploys; permissions are least-privilege (`contents: read`).
- Actions are pinned: GitHub-owned ones to a major tag, every other one to a full commit SHA with a version comment.
- Secrets in CI are throwaway values generated in the job, never repository secrets.
- The Content-Security-Policy (`web/security-headers.conf`) stays enabled; every relaxation is logged in DECISIONS.md and `npm run e2e:container` must pass.
- Every web component has a colocated Vitest browser spec (`<name>.component.spec.ts`, real Chromium).
- Every routed page has a Playwright spec (`web/e2e/pages/<page>.spec.ts`) with the API mocked, run on the desktop and mobile projects.
- Web tests use typed fixtures from the generated API models (`web/testing/fixtures`), locators by role or test id only, and no fixed waits.
- `npm run test:coverage-check` must pass: no component without its spec, no skipped or focused tests.

## Design
- Angular Material 3 + CDK only; no other UI kit, no Tailwind.
- Colors only through theme tokens (`--mat-sys-*`); no hex values in components.
- Mobile-first, using the single breakpoints file `web/src/styles/_breakpoints.scss` (compact < 600, medium 600-839, expanded >= 840).
- Touch targets of at least 44x44 on compact screens; focus always visible.
- Color is never the only signal (icons and text accompany it).
- Respect prefers-reduced-motion.
- Fonts (Fraunces, Inter) and Material Symbols are self-hosted through npm; no CDN or Google Fonts requests.
- Tables become cards on compact screens.
- The brand lives in one place: `BrandMark` (mark | lockup) and `public/favicon.svg`; page titles read "Roastery - <page>" through the title strategy.
- Navigation only through `NAV_ITEMS` (`web/src/app/layout/nav-items.ts`): icon + visible text; icon-only controls get an aria-label and a tooltip; the active route is marked by more than color.
- Flags are SVG (`CountryFlag`, self-hosted country-flag-icons), never emoji.
- UI copy is written as complete English sentences (no string concatenation); dates, currency and numbers go through Angular pipes, so a future language feature stays a mechanical sweep.
- Status is always icon + text (price, stock, order and KPI statuses), never color or an icon alone.
- Currencies come only from the allowed list (`GET /pricing/currencies`); the UI never offers free-text currency input.

## Work (token saving)
- Do not explain the code or show whole files; summarize changes in at most 5 lines.
- Do not re-read files you just wrote; use grep instead of listing whole directories.
- Build/test in quiet mode (`dotnet build -v q`, `dotnet test --nologo -v q`); show only failures.
- For minor ambiguity, decide and record it in DECISIONS.md (1 line); do not ask.
- One milestone at a time. Conventional commit when done.
- Before each push: high-effort code review of the unpushed commits; fix confirmed findings, rerun the tests and commit before publishing.
- Documentation lives in /docs (README.md stays a short entry point that links there).
- The manual test plan (`docs/manual-test-plan.md`) changes in the same commit as any user-visible change.
