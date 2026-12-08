# Development

Back to the [README](../README.md).

## Local stack (recommended)

```bash
cp .env.example .env    # local-only defaults; change them if you like
scripts/dev.sh          # or scripts/dev.ps1: DB + MinIO, migrations, demo data, API on :5121, web on :4200
scripts/dev-reset.sh    # or scripts/dev-reset.ps1: drop the volumes so the next run reseeds
```

The script prints the URLs and the demo Admin and Customer credentials from `.env`. Every response carries an
`X-Correlation-Id`, which also prefixes the API's log lines; [api.http](../api.http) walks the role boundaries and the
order flow.

- **VS Code:** F5 on the "Full stack" compound starts the infrastructure, the API under the .NET debugger and Chrome on `ng serve`.
- **Visual Studio / Rider:** run `scripts/dev-infra.ps1` (or `.sh`) once, then start the Api `http` launch profile and `npm start` in `web`. The launch profile does not read `.env`: put the values from the generated `.vscode/api.env` in the Api user-secrets (`:` instead of `__`).

## API on your machine, MinIO in Docker

```bash
cp .env.example .env      # then fill in the passwords and Jwt__Key
docker compose up -d minio
dotnet tool restore
dotnet ef database update -p src/Infrastructure -s src/Api
dotnet user-secrets set "Jwt:Key" "<32+ random characters>" --project src/Api
dotnet user-secrets set "Jwt:Issuer" "coffeeshop" --project src/Api
dotnet user-secrets set "Jwt:Audience" "coffeeshop" --project src/Api
dotnet user-secrets set "Storage:AccessKey" "<MINIO_USER from .env>" --project src/Api
dotnet user-secrets set "Storage:SecretKey" "<MINIO_PASSWORD from .env>" --project src/Api
dotnet run --project src/Api
```

Development defaults point the API at LocalDB and at MinIO on `localhost:9000`. Set `Admin:Email` and
`Admin:Password` to seed an Admin user.

## Everything in Docker

```bash
docker compose up -d --build                                                  # production-like (Production)
docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build # Demo environment + demo seed
scripts/smoke.sh                                                              # or .ps1: health, demo catalogue, e2e:full
```

Services, in start order: `db` and `minio` (healthchecks), `minio-init` (creates the private bucket, exits 0) and
`migrate` (the migration bundle, exits 0), then `api` (HTTP only, `Outbox__Enabled=false`), `worker` (the same image
running only the outbox dispatcher; scale it with `--scale worker=2`) and `web`. Only web (8080) and MinIO (9000 for
presigned invoice URLs, 9001 console) are published, on 127.0.0.1 (`scripts/dev` adds SQL Server on 1433 through
`docker-compose.dev.yml`); the API
is reached through `/api`. api, worker and web run with a read-only root filesystem and a tmpfs `/tmp`.

The Demo environment is production-like (no Swagger, developer pages or dev clock) but allows `Seed__Demo=true`; only
the api gets it, plus the Admin user. Every setting comes from `.env` (documented in `.env.example`). Smoke checks the
demo stock counts, so manual stock changes make it fail; `docker compose -f docker-compose.yml -f
docker-compose.demo.yml down -v` resets the data. Repeated smoke runs on the same data pass. `down` without `-v` keeps the data, and the seeder skips itself.

## Production images

```bash
docker build -f src/Api/Dockerfile -t coffeeshop-api .
docker build -f src/Api/Dockerfile --target migrate -t coffeeshop-migrate .
docker build -t coffeeshop-web web
```

All three run as non-root and take optional OCI label build args (`VERSION`, `REVISION`, `CREATED`, `SOURCE`). The API and
the web app listen on 8080. Configuration and secrets are passed at run time only. Outside Development, migrations are
applied only by the bundle, which exits 0 on success and can be rerun:

```bash
docker run --rm -e ConnectionStrings__Default="<connection string>" coffeeshop-migrate
```

`--connection "<connection string>"` works too. nginx sends the security headers and the Content-Security-Policy
(`web/security-headers.conf`); `npm run e2e:container` in `web` checks them in a browser against the running web
container (`E2E_BASE_URL`, default http://localhost:8080).

## Configuration

| Setting | Purpose | Default |
|---|---|---|
| `ConnectionStrings__Default` | SQL Server connection | LocalDB in Development |
| `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience` | Token signing; the app refuses to start without them (key ≥ 32 chars) | — |
| `Admin__Email`, `Admin__Password` | Seed an Admin user at startup when both are set | — |
| `Seed__Demo`, `Seed__CustomerEmail`, `Seed__CustomerPassword` | Demo catalogue, stock, customer and orders (Development or Demo only) | — |
| `Storage__Endpoint`, `Storage__PublicEndpoint` | Internal S3 endpoint, and the one used to sign browser URLs | `http://localhost:9000` in Development |
| `Storage__Bucket`, `Storage__AccessKey`, `Storage__SecretKey`, `Storage__Region` | Bucket and credentials | `coffeeshop-invoices`, `us-east-1` |
| `Storage__CreateBucketIfMissing` | Create the private bucket at startup | `true` in Development |
| `Outbox__Enabled`, `Outbox__PollIntervalMs`, `Outbox__BatchSize`, `Outbox__MaxAttempts` | Dispatcher loop (disable to host it separately) | `true`, `1000`, `20`, `5` |
| `Pricing__DefaultCurrency`, `Pricing__AllowedCurrencies` | Default currency and the comma-separated currencies a new price may use (no conversion; the default must be in the list) | `MXN`, `MXN,USD` |
| `Inventory__LowStockG`, `Inventory__CriticalStockG` | Stock status thresholds in grams (critical < low) | `2000`, `500` |
| `Dev__ClockOffsetDays` | Shifts the app clock by whole days (Development only; startup fails elsewhere). Tokens and presigned URLs keep the real time | — |

## Tests

```bash
dotnet test --nologo -v q
```

Docker must be running: integration tests start one shared SQL Server and one MinIO container. SQL Server tests in
`Infrastructure.Tests` use a temporary LocalDB database on Windows.

Web (Node.js 24 or 26, from `/web`):

```bash
npm ci
npm run e2e:install    # Chromium for both test layers, inside node_modules
npm test               # coverage check + Vitest component tests in Chromium
npm run e2e            # Playwright page tests, desktop and mobile, API mocked
npm run e2e:container  # CSP, headers and caching against the running web container
npm start              # http://localhost:4200, /api proxied to the API on :5121
```

`npm run e2e:full` runs the purchase flow (`web/e2e/full/purchase-flow.spec.ts`) with no mocks against a running
stack. It needs `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` equal to the stack's `Admin__Email` / `Admin__Password`. On
a stack with the demo seed (`scripts/dev`) it also checks the KPI status counts, which needs fresh data
(`scripts/dev-reset` first); the default compose stack on :8080 has no demo seed and skips the counts (the demo stack has it):

```bash
E2E_BASE_URL=http://localhost:4200 E2E_ADMIN_EMAIL=<Admin__Email> E2E_ADMIN_PASSWORD=<Admin__Password> npm run e2e:full
```

The run writes real data: a price for tomorrow, a restock, an order, and a USD price on the Mandheling 500 g SKU
(prices are insert-only, so that SKU stays in USD until the next reset).

CI (`.github/workflows/ci.yml`) runs the same commands in four jobs: backend, frontend, e2e, then images-and-stack.
That last job builds the images without pushing, scans them with Trivy, and starts the demo stack with a throwaway `.env`
generated in the job. It then runs `scripts/smoke.sh` and `npm run e2e:container`. Failure artifacts are on the run page. Dependabot
(`.github/dependabot.yml`) opens one grouped PR per ecosystem each week.

After an API change, regenerate the contract with `UPDATE_OPENAPI=1 dotnet test --filter Committed_document` and the
client with `npm run gen:api`.

## Project structure

```
src/Domain           Entities, PriceResolver, order state machine
src/Application      Use-case services and ports (IFileStorage, IMessageBus, IOrderService)
src/Infrastructure   EF Core, Identity, outbox and bus, S3 storage, invoices, migrations, demo seeder
src/Api              Minimal API endpoints, auth, OpenAPI, Dockerfile
tests/*.Tests        Domain, Application, Infrastructure and Api (integration) tests
web/                 Angular app: src/app (core, layout, shared, features, pages, generated api), e2e, testing/fixtures
docs/                Architecture, development, manual test plan, known issues, backlog
docker-compose.yml   db, minio, minio-init, migrate, api, worker, web (nginx); docker-compose.demo.yml adds the demo seed, docker-compose.dev.yml the SQL port for scripts/dev
openapi.json         Committed API contract, kept in sync by a test
```
