# Deploy

The server needs three things in production: **Node 24 with public HTTPS**, a
**Postgres** database and **Stripe test-mode keys**. Claude and ChatGPT then
connect to `https://<your-domain>/mcp`.

## Environment variables

| Variable                 | Required    | Value                                                                                                                                            |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `STRIPE_SECRET_KEY`      | Yes         | `sk_test_…`. The server refuses live keys.                                                                                                       |
| `STRIPE_PUBLISHABLE_KEY` | Yes         | `pk_test_…`                                                                                                                                      |
| `DATABASE_URL`           | Yes         | Postgres URL. On serverless hosts, use a **pooled** URL.                                                                                         |
| `PUBLIC_BASE_URL`        | Recommended | Public origin without a trailing slash, e.g. `https://shop.example`. Used for Buy links and to accept the order page's capture and cancel posts. |
| `LOG_LEVEL`              | No          | `info` by default                                                                                                                                |
| `PORT`                   | No          | `3000` by default; most hosts set it                                                                                                             |

Without `PUBLIC_BASE_URL`, links use the request host. On Vercel production
the server falls back to the project's production domain.

## Any Node host

1. **Create the database:** Postgres, tested with version 17.
2. **Migrate and seed** from your machine, with the database's direct URL:

   ```sh
   DATABASE_URL="postgresql://…" pnpm db:deploy
   DATABASE_URL="postgresql://…" pnpm db:seed
   ```

   A variable set on the command line wins over a local `.env`.

3. **Build and start** on the host:

   ```sh
   pnpm install --frozen-lockfile
   pnpm build
   pnpm start
   ```

4. **Put it behind HTTPS.** The app trusts one proxy hop for
   `X-Forwarded-Proto`, which fits a load balancer or platform router in front
   of it.

## Vercel, step by step

The repository includes `vercel.json`: it selects the NestJS preset and runs
`pnpm build`. Vercel turns `src/main.ts` into one function and reads Node 24
from `engines` in `package.json`.

1. **Import the repository:** Vercel → Add New → Project → pick this
   repository. Keep the detected settings.
2. **Add a database:** in the project, **Storage → Create → Neon** (Postgres)
   and connect it to the project. It sets `DATABASE_URL` with the **pooled**
   host (`-pooler`), which the functions need.
3. **Add the Stripe keys:** **Settings → Environment Variables**, for
   Production: `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`.
4. **Migrate and seed** with the **direct** URL, as in "Any Node host" step 2. The Neon integration also adds it as `DATABASE_URL_UNPOOLED`; copy it
   from Settings → Environment Variables. Migrations need a direct
   connection.
5. **Deploy:** push to the production branch, or **Deployments → Redeploy**.
6. **Custom domain (optional):** **Settings → Domains → Add**, create the DNS
   record Vercel shows, then set `PUBLIC_BASE_URL` to that origin and redeploy
   so Buy links use it.

## Stripe

- **Keys:** test mode only (Dashboard → Developers → API keys, Test mode on).
- **Payment methods:** the checkout uses automatic payment methods. Choose
  which ones show in Dashboard → Settings → Payment methods. Card and Link are
  enough for the demo.
- **Apple Pay and Google Pay:** register your domain in Dashboard → Settings →
  Payment methods → **Payment method domains**. Without it, the wallet buttons
  do not show.
- **Webhooks:** not needed. The order page reads the payment from Stripe on
  every load.

## Check the deploy

```sh
BASE=https://<your-domain>

curl -s $BASE/healthz

curl -s -X POST $BASE/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_products","arguments":{"query":"waterproof jacket","max_price":150}}}'
```

The second call returns the numbered text list with Buy links on your domain.
Then open `$BASE/checkout/trail-shell-jacket`, pay with `4242 4242 4242 4242`
and confirm as the supplier: the order ends "Captured".

## Connect Claude and ChatGPT

Add `https://<your-domain>/mcp` as a custom connector in Claude, or as a
custom MCP server in ChatGPT, with no authentication. The exact steps are in
[NOTES.md](../NOTES.md).

After changing the card or the tool, refresh the connector in the client: it
caches both.

## Troubleshooting

| Problem                                          | Fix                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| The client cannot connect                        | The URL must be public HTTPS and end in `/mcp`. Check `/healthz`.  |
| Buy links point to the wrong host                | Set `PUBLIC_BASE_URL` and redeploy.                                |
| Capture or decline returns 403                   | Open the order page on the same origin as `PUBLIC_BASE_URL`.       |
| "Too many connections" from Postgres             | Use the pooled `DATABASE_URL` for the app.                         |
| `prisma migrate deploy` fails through the pooler | Run migrations with the direct URL.                                |
| No Apple Pay or Google Pay button                | Register the domain in Stripe; the device must support the wallet. |

## Before going beyond a demo

See "Production notes" in [NOTES.md](../NOTES.md): price changes between
search and checkout, authorization holds that expire after about 7 days,
webhooks and abandoned checkouts. Keep Stripe in test mode until those are
handled.
