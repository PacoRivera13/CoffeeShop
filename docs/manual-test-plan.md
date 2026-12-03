# Manual test plan

Checklist for a hands-on pass over the customer and admin flows against the local stack. Fill in **Result** (Pass / Fail
plus a note) as you go; failures belong in [known-issues.md](known-issues.md) or a new issue.

## How to run this plan

1. Start from fresh data: `scripts/dev-reset.ps1` (or `.sh`), then `scripts/dev.ps1` (or `.sh`). It prints the URLs
   and the demo credentials from `.env`: Admin (`Admin__Email`) and demo customer (`Seed__CustomerEmail`).
2. Use a desktop browser window for every row unless the row says otherwise (C12 and C15 also use a 360 px width).
3. Run the rows top to bottom and fill in **Result** for each one; do not skip rows that depend on earlier ones.
4. Record a failure with what you saw, the time and, for API calls, the `X-Correlation-Id`, then add it to
   [known-issues.md](known-issues.md) or open an issue.
5. Update this plan in the same commit as any user-visible change.

## Before you start

- Web http://localhost:4200, API http://localhost:5121 (Swagger at `/swagger`), MinIO console http://localhost:9001.
- Rows run in order: later rows reuse state from earlier ones (C5 → C9 → C10, A2 → A4, A5 → A6, A11 is listed before A5, which changes stock).
- The catalogue lists **9 products**: the 6 demo products plus 3 that the migrations seed (Yirgacheffe, Huila,
  Mandheling, 20000 g each from the AddOrdering migration). Price and stock checks below use the **demo** products; the demo Yirgacheffe is the one
  from Ethiopia listed after Huehuetenango.
- Demo prices (MXN): Yirgacheffe 259 (500 g) / 489 (1 kg) until today + 7 days, then 284.90 / 537.90. Stock: Yirgacheffe
  1500 g, Cerrado 400 g.
- API checks can use [api.http](../api.http) (VS Code REST Client or Visual Studio) or curl with a token from `POST /auth/login`.
- Every API response carries `X-Correlation-Id`; the same id prefixes the API's console log lines for that request.

## Checklist

| ID | Role | Steps | Expected | Result |
|---|---|---|---|---|
| C1 | Anonymous | Open http://localhost:4200 without signing in. Look at every card; on the demo Yirgacheffe pick each grind/size. | The catalogue loads without a sign-in redirect and lists 9 products with current prices, each with an origin flag and the quality badge. Demo Yirgacheffe shows the pre-increase prices (259 / 489 MXN). Cards offer "Sign in to buy" instead of "Add to cart". | |
| C2 | Customer | Create an account at /register; sign out; sign in again. Then sign out and try the same email with a wrong password. | Registration lands on the shop signed in; sign out returns to /login; sign in works. A wrong password shows an error message and stays on /login. | |
| C3 | Customer | On a card, switch grind (Whole bean / Ground) and size (500 g / 1000 g) several times quickly. | The price follows the selected SKU; while it loads a progress bar shows, never the previous SKU's price. | |
| C4 | Customer | Add two different SKUs. In the cart, set a quantity to 1, to 50, then try 0 and 51; remove one line; reload the page. | Quantity stays within 1–50 (the stepper stops at both bounds). The removed line is gone; after the reload the remaining line and quantity are still there. | |
| C5 | Customer | Check out a cart with a demo Mexican coffee (e.g. Chiapas Altura). | The order detail shows each line with the unit price at ordering time ("Prices were fixed when the order was placed"), the total, and status Pending. | |
| C6 | Customer | Put 2 × demo Yirgacheffe 1 kg in the cart (2000 g; stock is 1500 g) and check out. | Checkout fails with a stock message naming the product, 2000 g needed and 1500 g available (API 409). The cart keeps its contents. | |
| C7 | Customer | Put any Cerrado SKU in the cart (smallest is 500 g; stock is 400 g) and check out. | Stock message shows 400 g available (API 409); no order is created. | |
| C8 | Customer | With a cart ready, open DevTools → Network → Offline, press checkout, then go back Online and press checkout again. | The retry reuses the same `Idempotency-Key` (visible in the request headers) and exactly one new order appears in /orders. | |
| C9 | Customer | Open the Pending order from C5, pay it, wait a few seconds on the order page, then open the invoice. | Status becomes Paid; the invoice section shows a wait state first (API 202), then a download link. The PDF opens and its footer reads "Demo receipt - not fiscally valid". | |
| C10 | Customer + Admin | Cancel the order paid in C9. As Admin, open Inventory and the ledger of that product. Then, as the demo customer, open the seeded Delivered order. | The cancelled order shows Cancelled; the ledger has a Release entry with the same grams as the order's Reserve entry. The Delivered order offers no cancel action (and `POST /orders/{id}/cancel` returns 409). | |
| C11 | Customer | Signed in as a customer, open /admin/prices and /admin/inventory by URL. With the customer token call `POST /prices` and `GET /admin/inventory`. | Both pages redirect to the shop. Both API calls return 403. | |
| C12 | Customer | DevTools device toolbar at 360 px wide: browse, open the menu, add to cart, open /orders. | Navigation is in a drawer (with Sign out at its end); a sticky cart bar appears once the cart has items; orders show as cards, not a table; nothing scrolls horizontally. | |
| C13 | Any | Toggle dark mode in the header, reload the page. | The theme stays as chosen after the reload. | |
| C14 | Any | Look at the toolbar and the sign-in page in light and dark themes; check the browser tab (favicon and title) on the shop, cart and sign-in pages; switch the system color scheme. | The Roastery bean mark with its visible crease and steam curl, and the "Roastery" wordmark, show in the toolbar and above the sign-in form in both themes. The tab shows the bean favicon (light and dark variants follow the system scheme) and titles like "Roastery - Shop". | |
| C15 | Customer | At desktop width and at 360 px, check every menu item; hover the theme toggle and (at 360 px) the cart icon; then Tab through the header from the start of the page. | Every menu item shows an icon and text; the theme toggle and the compact cart icon show a tooltip and are announced by name. The current page is marked by more than color (filled icon, underline or start bar). Focus moves left to right through the header with a visible focus ring. | |
| C16 | Anonymous | On the shop, read the origin line of each demo coffee. | Chiapas Altura, Veracruz Pluma and Oaxaca Pluma Hidalgo show the Mexican flag and "Mexico"; Huehuetenango Guatemala; Yirgacheffe Ethiopia; Cerrado Brazil. Flags are images, never emoji or letters. | |
| C17 | Customer | Look at the shop banner, any product card, the cart page with an item, and the page footer. | The banner reads "Small-batch roasted. Quality-checked before it ships."; every card has the "Roastery Quality Promise" badge; the cart shows "Roasted fresh to order and checked by our roasters, so every cup is one you'll love." right above Checkout; the footer reads "Demo store: products and promises are fictional." | |
| A1 | Admin | Sign in as Admin. Open the admin menu; then browse the shop, add to cart and open /orders. | The admin menu (Prices, Inventory, each with its icon) is visible. Customer pages still render for the Admin. | |
| A2 | Admin | Prices: for a demo SKU (e.g. Chiapas Altura WB 500 g) add a price effective tomorrow (UTC). Check the catalogue and the SKU's history. | The catalogue still shows today's price. History lists the new price first with a "Scheduled for <tomorrow>" chip; the current price keeps the "Current" chip. | |
| A3 | Admin | Add a price with a date before today (UTC); then add the A2 price again (same SKU and date). | The past date shows a 422 message about the date; the duplicate shows a 409 message about an existing price for that date. | |
| A4 | Admin | Stop the stack, set `Dev__ClockOffsetDays=2` in the shell (or add it to `.vscode/api.env`), start it again; check the catalogue and history of the A2 SKU. Remove the setting afterwards, and only once /admin/outbox?status=Pending is empty (see known-issues.md). | The API log starts with a `DEV CLOCK SHIFTED BY +2 DAYS` warning. The A2 price is now current in the catalogue and highlighted as Current in history. Demo Yirgacheffe still shows 259 / 489. | |
| A11 | Admin | Before A5 changes stock, and with only Healthy coffees ordered so far, open Inventory: compare Total stock with the sum of the stock column, read the status counts and hover (or, on a touch screen, tap) the help icon. Then restock Cerrado by 1000 g. | Total stock equals the sum of every product's stock (the ledger sum). Counts: Healthy 7 (4 demo coffees + the 3 migration-seed products at 20000 g), Low 1 (Yirgacheffe), Critical 1 (Cerrado); no Out of stock card. The tooltip shows the thresholds from the API (Low up to 2 kg, Critical up to 500 g). After the restock Cerrado (1400 g) moves from Critical to Low: Critical 0, Low 2. | |
| A5 | Admin | Inventory: restock the demo Yirgacheffe by 10000 g. Open its ledger. | Stock goes from 1500 g to 11500 g and its status chip changes from "Low stock" to "Healthy"; the KPIs show one more Healthy and one fewer Low. The ledger's newest entry is Restock +10000 g. | |
| A6 | Admin | For one product, add up every delta in its ledger (all pages). | The sum equals the stock figure shown in Inventory. | |
| A7 | Admin | Open `GET /admin/outbox` (api.http). Then `docker compose stop minio`, pay a new Pending order, check `/admin/outbox?status=Pending`; `docker compose start minio`, wait, check again and open the invoice. | Earlier flows appear as Done. With MinIO stopped the OrderPaid message stays Pending with attempts > 0, a later nextAttemptAt and a lastError; `/health` reports storage Unhealthy (503). After MinIO is back the message becomes Done and the invoice downloads. | |
| A8 | Admin | With the admin token call `GET /orders/{id}` for a customer's order. As a second customer, look through /orders and the order pages, and try the first customer's order id in the URL. | The Admin gets 200 for any order. The second customer only ever sees their own orders; another customer's order id shows "not found" (API 404). | |
| A9 | Admin | Prices: open the Currency select. Then, with api.http, `POST /prices` with a currency outside the allowed list (e.g. EUR). Then, also with api.http, add a USD price effective now (a full UTC timestamp: a plain date means 00:00, which the MXN price of a database migrated today outranks) for a migration-seed SKU (e.g. Mandheling WB 500 g) and check its history and the shop. | The select shows "MXN - Mexican Peso" preselected and only the allowed currencies (MXN, USD); there is no free-text field. The API answers 422 naming the allowed currencies. The USD price is Current in the history and the shop card shows it in US dollars ($). | |
| A10 | Admin | Prices: open the history of demo Yirgacheffe WB 500 g, then of Chiapas Altura WB 500 g. Restart the stack with `Dev__ClockOffsetDays=8` and open Yirgacheffe again (remove the setting afterwards as in A4). | The current price is highlighted (tonal background, accent bar, bold amount, "Current" chip); Yirgacheffe's +10% price shows "Scheduled for <date>" with a dashed outline; older prices are muted with the history icon and still readable. With the 8-day offset the highlight moves to the 284.90 price and 259 becomes Superseded. | |
| A12 | Any | Start the compose stack (`docker compose up -d --build`, migrations applied) and open http://localhost:8080 with the browser console open. Visit Shop, Sign in and Create account; toggle the theme and reload; check the response headers of the page. | No "Content Security Policy" messages in the console; icons, fonts and flags show. The chosen theme survives the reload without a flash. The page has Content-Security-Policy, X-Content-Type-Options and Referrer-Policy headers, and `Server: nginx` without a version. | |
