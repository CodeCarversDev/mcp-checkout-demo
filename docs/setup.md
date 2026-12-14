# Local setup

Run the server, the checkout and the card on your machine with Stripe in test
mode.

## Requirements

| Tool    | Version                    | Notes                                                   |
| ------- | -------------------------- | ------------------------------------------------------- |
| Node.js | 24.24 or newer 24.x        | `.nvmrc` pins it; `pnpm install` refuses other versions |
| pnpm    | 12 (from `packageManager`) | `corepack enable`, or `npm i -g pnpm@12`                |
| Docker  | With Compose v2            | Runs Postgres 17                                        |
| Stripe  | A free account             | Test-mode API keys only                                 |

## 1. Install

```sh
git clone <this repository>
cd mcp-checkout-demo
nvm use
corepack enable
pnpm install            # also generates the Prisma client
```

## 2. Configure

```sh
cp .env.example .env
```

| Variable                 | Required | Value                                                                       |
| ------------------------ | -------- | --------------------------------------------------------------------------- |
| `STRIPE_SECRET_KEY`      | Yes      | `sk_test_…` from Stripe Dashboard → Developers → API keys, **Test mode** on |
| `STRIPE_PUBLISHABLE_KEY` | Yes      | `pk_test_…` from the same page                                              |
| `DATABASE_URL`           | Yes      | Already set for the local Docker database                                   |
| `PUBLIC_BASE_URL`        | No       | Leave empty locally: links use the request host                             |
| `LOG_LEVEL`              | No       | `info` by default                                                           |
| `PORT`                   | No       | `3000` by default                                                           |

The server checks the keys at startup and refuses to start with a live or
missing key.

## 3. Database

```sh
pnpm db:up                       # Postgres 17 on 127.0.0.1:5434
pnpm db:deploy                   # create the tables
pnpm db:seed                     # load prisma/catalog.json (14 products)
```

Re-running `pnpm db:seed` resets prices and stock to the file.
`pnpm db:down` stops the database; `docker compose down -v` also deletes its
data.

## 4. Run

```sh
pnpm dev                         # http://localhost:3000, reloads on change
```

The home page shows the connector URL, `http://localhost:3000/mcp`.

## 5. Try it

**The tool and the text fallback.** Run `npx @modelcontextprotocol/inspector`,
choose **Streamable HTTP**, connect to `http://localhost:3000/mcp`, list the
tools and call `search_products` with `query: "waterproof jacket"` and
`max_price: 150`. The resource `ui://search/results.html` is the card.

**The checkout.** Open `http://localhost:3000/checkout/trail-shell-jacket`.

| Card number           | Result                             |
| --------------------- | ---------------------------------- |
| `4242 4242 4242 4242` | Approved                           |
| `4000 0000 0000 0002` | Declined: the form shows the error |
| `4000 0025 0000 3155` | Asks for 3D Secure, then approves  |

Use any future date, any CVC and any postal code. After paying, the order page
shows "Authorized, not charged yet". **Simulate supplier confirmation**
captures the payment; **Supplier declined** releases the hold.

**Out of stock.** `http://localhost:3000/checkout/ultralight-wind-jacket`
shows a message and takes no payment.

## Using the card in Claude or ChatGPT

Claude and ChatGPT connect from their own servers, so they cannot reach
`localhost`. Deploy the server ([deploy.md](deploy.md)) and add its public
`/mcp` URL as a connector ([NOTES.md](../NOTES.md)). A tunnel also works if it
passes streaming responses; Cloudflare quick tunnels do not, so they fail.

## Commands

| Command                         | Does                                                    |
| ------------------------------- | ------------------------------------------------------- |
| `pnpm dev`                      | Server with reload                                      |
| `pnpm build` / `pnpm start`     | Production build and server                             |
| `pnpm test`                     | Unit tests: no database, no network                     |
| `pnpm check`                    | Format check, lint, type check, tests and build         |
| `pnpm format` / `pnpm lint:fix` | Fix formatting and what the linter can                  |
| `pnpm db:up` / `pnpm db:down`   | Start or stop the local Postgres                        |
| `pnpm db:migrate`               | Create a migration after editing `prisma/schema.prisma` |
| `pnpm db:deploy`                | Apply migrations                                        |
| `pnpm db:seed`                  | Load or reset the catalog                               |

## Changing the catalog

Edit `prisma/catalog.json` and run `pnpm db:seed`. Images must come from a
host the card allows: `CARD_IMAGE_DOMAINS` in `src/config/constants.ts`
(`images.unsplash.com` by default).

## Troubleshooting

| Problem                                  | Fix                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm install` fails on the engine check | Use Node 24.24 or newer 24.x: `nvm use`                                               |
| The server refuses to start (Stripe key) | Put **test** keys (`sk_test_…`, `pk_test_…`) in `.env`                                |
| `pnpm db:up` fails: port 5434 in use     | Stop the other service, or change the port in `docker-compose.yml` and `DATABASE_URL` |
| The checkout page has no payment form    | Check the publishable key and the browser console                                     |
