# Architecture

One NestJS server does three jobs: it is the MCP server the chat client talks
to, it serves the in-chat card, and it hosts the checkout and order pages.
Postgres holds the catalog and the orders. Stripe holds the payments, and the
order page always reads payment status from Stripe.

## The flow

```mermaid
sequenceDiagram
    actor Person
    participant Chat as Claude or ChatGPT
    participant Server as This server
    participant DB as Postgres
    participant Stripe

    Person->>Chat: "find a waterproof jacket under $150"
    Chat->>Server: tools/call search_products (/mcp)
    Server->>DB: matching in-stock products
    Server-->>Chat: text list + card data + card URI
    Chat->>Server: resources/read ui://search/results.html
    Chat-->>Person: card with Buy buttons
    Person->>Server: Buy → GET /checkout/:id
    Server->>DB: re-read price and stock
    alt out of stock
        Server-->>Person: "Out of stock", no payment
    else in stock
        Server->>Stripe: create PaymentIntent (manual capture)
        Server->>DB: create order (awaiting payment)
        Server-->>Person: checkout page with the Payment Element
        Person->>Stripe: confirm with a card (test mode)
        Stripe-->>Person: redirect to /order/:id
        Person->>Server: GET /order/:id
        Server->>Stripe: read status → requires_capture
        Server-->>Person: "Authorized, not charged yet"
        Person->>Server: POST /order/:id/capture (supplier confirms)
        Server->>Stripe: capture → succeeded
        Server-->>Person: "Captured"
    end
```

A decline (`POST /order/:id/cancel`) cancels the PaymentIntent instead, which
releases the hold: "Canceled, hold released".

## The MCP tool: `search_products`

- **Endpoint:** Streamable HTTP at `/mcp`, stateless, no auth.
- **Annotations:** `readOnlyHint: true`, `destructiveHint: false`,
  `idempotentHint: true`, `openWorldHint: false`.
- **Description:** plain and factual, with no wording that steers the model
  or promotes products (`src/config/constants.ts`).

| Input       | Type    | Required | Default | Notes                                         |
| ----------- | ------- | -------- | ------- | --------------------------------------------- |
| `query`     | string  | Yes      |         | 1 to 200 characters after trimming.           |
| `max_price` | number  | No       |         | All-in price cap in USD, inclusive. Positive. |
| `limit`     | integer | No       | 3       | 1 to 5. Out of range is a tool error.         |

**Matching:** every word of `query` must appear in the title or description,
case-insensitive, singular or plural. Out-of-stock products are never
returned. Results keep catalog order.

**Result**, three parts with the same products, prices, stock and links:

- `content`: the text fallback, for clients without cards:

  ```text
  Found 2 products for "waterproof jacket" under $150:

  1. Waterproof trail shell jacket: $125.72 all-in (price + shipping + tax), Only 2 left
     Buy: https://<host>/checkout/trail-shell-jacket
  2. Packable waterproof rain jacket: $91.32 all-in (price + shipping + tax), In stock
     Buy: https://<host>/checkout/packable-rain-jacket
  ```

  With no match: `No products matched "<query>" under $<max>.`

- `structuredContent`: `{ query, maxPrice, products[] }`, the data for the
  card.
- `_meta.ui.resourceUri`: `ui://search/results.html`, the card.

**All-in price** = price + shipping + tax on the price, rounded to the cent.
"Only n left" shows at stock 3 or fewer.

## The card

`card/` is a small TypeScript app built with the MCP Apps SDK
(`@modelcontextprotocol/ext-apps`). Vite bundles it into one HTML file
(`dist/card/mcp-app.html`) that the server returns as the `ui://` resource.

- Up to 3 tiles: photo, title, all-in price, stock and Buy.
- Buy asks the host to open the checkout URL; the host may ask the person to
  confirm the link.
- It uses the host's theme variables, so it follows light and dark mode, and
  reports its height so the host sizes the frame to fit.
- Its content security policy allows images from `images.unsplash.com` only.

## Checkout and orders

| Route                     | Does                                                               |
| ------------------------- | ------------------------------------------------------------------ |
| `GET /`                   | Home page with the connector URL                                   |
| `GET /checkout/:id`       | Re-checks price and stock, creates the PaymentIntent and the order |
| `GET /order/:id`          | Reads the payment from Stripe and shows the order status           |
| `POST /order/:id/capture` | Supplier confirms: captures the payment                            |
| `POST /order/:id/cancel`  | Supplier declines: cancels the PaymentIntent and releases the hold |
| `GET /healthz`            | Health check                                                       |

- **Re-check before payment.** The checkout reads price and stock from the
  database right before it creates the PaymentIntent; the database stands in
  for the supplier. Out of stock means no PaymentIntent.
- **Authorize, then capture.** The PaymentIntent uses
  `capture_method: 'manual'` and automatic payment methods. The Stripe
  Dashboard decides which ones show: Card and Link by default, Apple Pay and
  Google Pay where the device supports them and the domain is registered.
- **Status from Stripe.** Every order page load reads the PaymentIntent and
  updates the stored status if it changed. No webhooks are needed for the
  demo.
- **Idempotent Stripe calls.** Capture and cancel use one idempotency key per
  payment, so a double click cannot charge twice.

| Order status       | Stripe PaymentIntent                         | Page shows                  |
| ------------------ | -------------------------------------------- | --------------------------- |
| `awaiting_payment` | any other, such as `requires_payment_method` | Payment not completed       |
| `processing`       | `processing`                                 | Processing payment          |
| `authorized`       | `requires_capture`                           | Authorized, not charged yet |
| `captured`         | `succeeded`                                  | Captured                    |
| `canceled`         | `canceled`                                   | Canceled, hold released     |

## Data

Two tables (`prisma/schema.prisma`):

- **products:** the catalog loaded from `prisma/catalog.json` by
  `pnpm db:seed`: id, title, description, image URL, price, shipping, tax rate,
  stock and supplier ETA.
- **orders:** our order id, the PaymentIntent id, the product, the amount
  charged and the last known status.

## Code layout

NestJS in layers: **routes → services → repositories / providers**. Routes
only delegate; services hold the logic and validation; repositories only touch
Prisma; each provider wraps one external system.

| Folder             | Holds                                                        |
| ------------------ | ------------------------------------------------------------ |
| `src/routes`       | Controllers: `/mcp`, `/checkout/:id`, `/order/:id`, home     |
| `src/services`     | Search, checkout, orders and the MCP server setup            |
| `src/repositories` | Catalog and orders over Prisma                               |
| `src/providers`    | Stripe                                                       |
| `src/validators`   | Zod schemas: tool input, catalog, environment                |
| `src/views`        | Server-rendered HTML for the home, checkout and order pages  |
| `src/filters`      | Turns errors into pages or JSON-RPC errors                   |
| `src/guards`       | `SameOriginGuard` for the capture and cancel posts           |
| `src/lib`          | Shared helpers: Prisma client, logging, errors, money, text  |
| `card/`            | The in-chat card                                             |
| `prisma/`          | Schema, migration, catalog and seed                          |
| `test/`            | Unit tests: services against fake repositories and providers |

## Security measures

- **The order link is the key.** There is no login: whoever has an order link
  answers for the supplier, by design. Order ids are random cuid2 values that
  cannot be guessed.
- **Test mode only.** The environment check refuses a live Stripe key or a
  missing one, so the server does not start.
- **Cross-site posts refused.** Capture and cancel only accept posts from the
  order page itself (`Sec-Fetch-Site` and `Origin` checks).
- **No secrets in the browser.** The page gets only the publishable key and
  the PaymentIntent's client secret.
- **Escaped output.** Every value in the server-rendered pages is HTML-escaped.
- **Read-only tool.** `search_products` changes nothing; payments happen only
  on the checkout page, after a person confirms.
