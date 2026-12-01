# Architecture

Back to the [README](../README.md).

## Stack

| Area | Choice |
|---|---|
| Runtime | .NET 10 (LTS), ASP.NET Core minimal APIs |
| Data | EF Core 10, SQL Server 2022 (READ_COMMITTED_SNAPSHOT), LocalDB for development |
| Auth | ASP.NET Core Identity, JWT bearer tokens (HS256, 60 min); Admin and Customer roles |
| Messaging | Transactional outbox, `IMessageBus` with an in-process bus (broker-agnostic, SQS-ready) |
| Storage | `IFileStorage` over AWSSDK.S3; MinIO locally, S3 later |
| Documents | QuestPDF (Community licence) |
| Front end | Angular 22 (standalone, signals, zoneless), Angular Material 3 + CDK, ng-openapi-gen client |
| Tests | xUnit + Testcontainers (SQL Server, MinIO); Vitest browser mode and Playwright + axe-core for the web |

## Order, payment and invoice flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as API
    participant DB as SQL Server
    participant D as Outbox dispatcher
    participant S as MinIO

    C->>A: POST /orders (Idempotency-Key)
    A->>DB: one transaction: reserve grams, insert order + lines, OrderCreated in outbox
    A-->>C: 201 order (prices frozen)
    C->>A: POST /orders/{id}/pay
    A->>DB: one transaction: status Paid, OrderPaid in outbox
    A-->>C: 200
    C->>A: GET /orders/{id}/invoice
    A-->>C: 202 pending, Retry-After: 2
    D->>DB: claim due messages (UPDLOCK, READPAST)
    D->>S: render PDF and upload invoices/{orderId}.pdf
    D->>DB: insert Invoice row, ProcessedMessage marker, mark Done
    C->>A: GET /orders/{id}/invoice
    A-->>C: 200 url (5 min), expiresAt, invoiceNumber
    C->>S: GET presigned URL
    S-->>C: PDF
```

## Domain model

```mermaid
erDiagram
    PRODUCT ||--o{ SKU : has
    PRODUCT ||--o| INVENTORY : "stock in grams"
    PRODUCT ||--o{ INVENTORY_MOVEMENT : "ledger (append-only)"
    SKU ||--o{ EFFECTIVE_PRICE : "priced by (append-only)"
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_LINE : contains
    ORDER_LINE }o--|| EFFECTIVE_PRICE : "freezes"
    ORDER ||--o| INVOICE : "receipt"
```

## Key rules

- The current price of a SKU is the row with the greatest `effective_from <= asOf`; prices are insert-only and use one of `Pricing__AllowedCurrencies` (no conversion, so a mixed-currency cart cannot be ordered).
- Price history items carry a status (Current, Scheduled, Superseded) computed on the server's clock, so `Dev__ClockOffsetDays` applies.
- An order line freezes its unit price; stock is reserved in grams (`size_g × qty`) in the same transaction, never oversold.
- Stock status: 0 g Out of stock, up to `Inventory__CriticalStockG` Critical, up to `Inventory__LowStockG` Low, else Healthy.
- The same `Idempotency-Key` from the same customer returns the original order without side effects.
- Outbox delivery is at-least-once; handlers are idempotent through `ProcessedMessage` and deterministic keys.
- Invoices are demo receipts (not fiscal documents); download links are presigned and expire after 5 minutes.

The full rules live in [CLAUDE.MD](../CLAUDE.MD); decisions and trade-offs in [DECISIONS.md](../DECISIONS.md).

## API

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Anonymous |
| GET | `/auth/me` | Authenticated |
| GET | `/products`, `/skus/{id}/price?asOf=` | Anonymous |
| GET | `/pricing/currencies` | Anonymous |
| POST | `/prices` | Admin |
| GET | `/skus/{id}/prices` | Admin |
| POST | `/orders` (optional `Idempotency-Key`) | Customer |
| GET | `/orders`, `/orders/{id}` | Owner (Admin for `{id}`) |
| POST | `/orders/{id}/pay`, `/orders/{id}/cancel` | Owner |
| GET | `/orders/{id}/invoice` | Owner or Admin |
| GET | `/admin/inventory`, `/admin/inventory/summary`, `/admin/inventory/{productId}/movements` | Admin |
| POST | `/admin/inventory/{productId}/restock` | Admin |
| GET | `/admin/outbox?status=Pending\|Done\|Failed&page=&pageSize=` | Admin |
| GET | `/health` (liveness + SQL Server + bucket), `/health/live` | Anonymous |

The full contract, status codes included, is in [openapi.json](../openapi.json); [api.http](../api.http) walks through it.

## Milestones

| Milestone | Scope |
|---|---|
| 1–2 | Solution, domain, effective prices; Identity, JWT, roles; admin price management |
| 3 | Orders, gram-based inventory, transactional outbox, admin inventory |
| 4 | MinIO storage, PDF invoices, presigned downloads |
| 5 | Angular app: design system, auth, customer flow, admin screens, full-stack purchase spec |
| 6 | Demo seeder, local dev environment, debugging and inspection, manual test plan |
| UX-1 | Origin country codes, allowed currencies, price and stock statuses, inventory summary |
| UX-2 | Roastery brand mark, navigation icons, SVG origin flags, quality promise |
| UX-3 | Currency select, price status highlights, inventory KPIs, documentation |
