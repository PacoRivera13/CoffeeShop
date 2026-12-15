# CoffeeShop · Roastery

[![CI](https://github.com/PacoRivera13/CoffeeShop/actions/workflows/ci.yml/badge.svg)](https://github.com/PacoRivera13/CoffeeShop/actions/workflows/ci.yml)

A specialty coffee shop built as a .NET + Angular baseline. "Roastery" is the storefront: customers browse
single-origin coffees, buy by the bag and download invoices; admins schedule prices and manage stock in grams.
It is a demo store: products, prices and promises are fictional.

![The Roastery landing page: single-origin coffee beans, by the bag](docs/images/landing-desktop.png)

| Shop | Landing page, dark theme |
|---|---|
| <img src="docs/images/shop-desktop.png" alt="The shop: coffee cards with grind and size choices and prices"> | <img src="docs/images/landing-desktop-dark.png" alt="The landing page in the dark theme"> |

| Phone | Shop on a phone, dark theme |
|---|---|
| <img src="docs/images/landing-mobile.png" alt="The landing page on a phone" width="260"> | <img src="docs/images/shop-mobile-dark.png" alt="The shop on a phone in the dark theme" width="260"> |

Screenshots are regenerated with `npm run screenshots` (in `web/`, with the app running).

## Features

- **Effective-price catalogue:** prices are insert-only rows with an `effective_from`; the current price is the latest one in force. Scheduled prices take over on their own. Currencies come from an allowed list, with no conversion.
- **Orders:** a cart with idempotent checkout; order lines freeze the price; pay and cancel; mixed-currency carts are refused.
- **Gram-based inventory:** stock per product in grams, reserved per order line (`size_g × qty`) in the same transaction, with an append-only ledger, stock statuses (Healthy, Low, Critical, Out of stock) and KPIs.
- **Transactional outbox:** events are written with the state change and delivered at least once to idempotent handlers.
- **Invoices:** PDF receipts generated after payment, stored in MinIO (S3-compatible), downloaded through short-lived presigned URLs.
- **Brand and design system:** a photo-led landing page, an Angular Material 3 theme (espresso and caramel on warm stone, light and dark) driven only by tokens, mobile-first, the Roastery brand mark, icon + text navigation, SVG origin flags and a [brand kit](docs/brand/README.md).

## Architecture

```mermaid
flowchart LR
    browser["Browser<br/>Angular (Roastery)"]

    subgraph api["CoffeeShop.Api (ASP.NET Core minimal APIs)"]
        endpoints["Endpoints<br/>auth · catalog · prices · orders · inventory · invoices"]
        dispatcher["Outbox dispatcher<br/>(Outbox__Enabled)"]
    end

    subgraph core["Application + Domain"]
        services["Services and ports<br/>IOrderService · IFileStorage · IMessageBus"]
        domain["Domain<br/>Order · PriceResolver · InventoryMovement"]
    end

    handlers["Handlers<br/>invoice · notification"]
    sql[("SQL Server")]
    minio[("MinIO / S3")]

    browser -->|JWT| endpoints --> services --> domain
    services --> sql
    dispatcher -->|claim due messages| sql
    dispatcher --> handlers --> sql
    handlers -->|upload PDF| minio
    browser -.->|presigned URL| minio
```

More diagrams (order and invoice flow, domain model) and the API overview are in [docs/architecture.md](docs/architecture.md).

## Prerequisites

- .NET 10 SDK
- Node.js 24+ (the web app lives in `/web`)
- Docker Desktop (SQL Server, MinIO and the integration tests run in containers)

## Quick start

```bash
cp .env.example .env    # local-only defaults; change them if you like
scripts/dev.sh          # or scripts/dev.ps1: DB + MinIO, migrations, demo data, API on :5121, web on :4200
scripts/dev-reset.sh    # or scripts/dev-reset.ps1: drop the volumes so the next run reseeds
```

Open http://localhost:4200. The script prints the URLs and the demo sign-ins.

**Demo credentials** are never hardcoded: the Admin user comes from `Admin__Email` / `Admin__Password` and the demo
customer from `Seed__CustomerEmail` / `Seed__CustomerPassword`, all read from your `.env` (copied from
[.env.example](.env.example)). The demo seed runs only in Development (`Seed__Demo=true`, set by `scripts/dev`) or Demo.

## Docker stack

```bash
docker compose up -d --build                                                  # production-like, no demo data
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build # Demo environment with demo data
scripts/smoke.sh                                                              # or scripts/smoke.ps1, against the demo stack
docker compose down                                                           # keeps data; add -v to wipe it
```

Migrations run once (`migrate`) before the API and the outbox `worker` start (`--scale worker=2` works). Ports: web app
http://localhost:8080 (the API only through `/api`), MinIO 9000 for invoice downloads and its console 9001 (SQL Server is
published on 1433 only by `scripts/dev`). Set `Jwt__Key` in `.env` first; SQL Server needs about 2 GB of memory.

Other ways to run it (IDE debugging, IDE debugging, user-secrets) and every setting are in
[docs/development.md](docs/development.md).

## Tests

```bash
dotnet test --nologo -v q          # domain, application, infrastructure and HTTP integration tests (Docker running)
cd web
npm ci && npm run e2e:install      # once: packages and Chromium
npm test                           # coverage check + Vitest component tests in Chromium
npm run e2e                        # Playwright page tests, desktop and mobile, API mocked
npm run e2e:container              # CSP, headers and caching against the running web container
npm run e2e:full                   # purchase flow against a running stack (see docs/development.md)
```

Manual checks before a release: [docs/manual-test-plan.md](docs/manual-test-plan.md).

## CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every pull request and push to main; it never publishes images or deploys.
- **backend**: the solution builds with warnings as errors and every .NET test passes (Testcontainers SQL Server and MinIO).
- **frontend**: every component has a spec, Vitest passes in Chromium, and the production build fits the bundle budgets.
- **e2e**: every routed page passes Playwright on desktop and mobile with the API mocked.
- **images-and-stack**: the three images build, carry no fixable CRITICAL vulnerability (Trivy), the demo stack passes `scripts/smoke.sh`, and the web image passes `e2e:container` (CSP).
- On failure, test results, Playwright reports and compose logs are under **Artifacts** on the run page (or `gh run download <run-id>`).

## Documentation

| Document | What it covers |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Diagrams, API overview, key rules, milestones |
| [docs/development.md](docs/development.md) | Running locally, Docker, debugging, configuration, test details, project layout |
| [docs/manual-test-plan.md](docs/manual-test-plan.md) | Manual test plan for the customer and admin flows |
| [docs/brand/README.md](docs/brand/README.md) | Brand kit: logo, colors, type, voice, photography ([visual sheet](docs/brand/brand-sheet.html)) |
| [docs/known-issues.md](docs/known-issues.md) | Known issues and deliberate deferrals |
| [docs/backlog.md](docs/backlog.md) | Future features and deferred UI enhancements |
| [DECISIONS.md](DECISIONS.md) | Design decisions and trade-offs, one line each |
| [CLAUDE.MD](CLAUDE.MD) | Project rules and conventions |
| [openapi.json](openapi.json) | The API contract, kept in sync by a test; Swagger UI at `/swagger` in Development |
| [api.http](api.http) | Request walkthrough for VS Code REST Client / Visual Studio |
