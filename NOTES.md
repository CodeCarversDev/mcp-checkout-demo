# Notes: running the demo in Claude, ChatGPT and Gemini

How to add the connector in each client, what was tested, and what did not
work. Everything runs in Stripe test mode.

**Connector URL:** `https://mcp-checkout.demo.codecarvers.dev/mcp`
(Streamable HTTP, no auth).

## Claude (web): tested, card shows

1. Open **claude.ai/settings/connectors**, select **Add custom connector**.
2. Name `Trail & Travel`, paste the `/mcp` URL, leave OAuth empty, **Add**.
   It shows **Connected** with the tool `search_products`.
3. In a new chat, open **+ → Connectors** and turn **Trail & Travel** on.
4. Send "Use Trail & Travel to find a waterproof jacket under $150". Claude
   calls `search_products` and shows the card with both jackets and Buy.
5. Buy opens the checkout after Claude asks to confirm the link. Pay with the
   test card `4242 4242 4242 4242`, then select "Simulate supplier
   confirmation": the order ends "Captured" (Stripe `succeeded`).

With web search on, the plain prompt "find a waterproof jacket under $150"
got web results instead. Naming the connector, or turning web search off,
makes Claude use it.

Claude Code (no cards, text list):
`claude mcp add --transport http checkout-demo https://mcp-checkout.demo.codecarvers.dev/mcp`.

## ChatGPT: tested, card and payment path

1. Open **chatgpt.com/plugins**, select **+ → Add custom MCP server**.
2. Name `Trail & Travel`, the `/mcp` URL, **No authentication**; accept the
   risk warning and select **Create as a plugin**, then install it.
3. In a new chat, type `@`, pick **Trail & Travel** and send "find a
   waterproof jacket under $150". The card shows both jackets with Buy.
4. Buy opens the checkout. The test card `4242 4242 4242 4242` authorizes
   $125.72 (Stripe `requires_capture`, nothing charged); "Simulate supplier
   confirmation" captures it (Stripe `succeeded`).
5. After changing tool metadata or the card, **Refresh** the connection on the
   same page, or add it again.

## Gemini: not tested

- The Gemini app (personal accounts) accepts a remote MCP server that follows
  the standard spec; not with a work or school account.
- Gemini Enterprise: an admin adds it; Streamable HTTP only, which this
  server uses.
- No source confirms Gemini renders MCP Apps cards; expect the text list.
- Quickest test: Gemini CLI with an `httpUrl` entry for `/mcp` in
  `settings.json`.

## Checked on a local server (Stripe test mode)

- MCP Inspector CLI: "waterproof jacket" under $150 returns the numbered text
  list with Buy links; `limit` 6 is rejected; the card resource is one HTML file.
- Payment path: 4242 card, order "Authorized, not charged yet" (Stripe
  `requires_capture`), supplier confirmation, "Captured" (Stripe `succeeded`).
- Supplier declined: "Canceled, hold released" (Stripe `canceled`).
- Out of stock: message shown and no PaymentIntent created.
- Light and dark mode, down to 360 px wide.

## Design choices

- **NestJS instead of plain Express.** Same Express underneath; chosen
  because the demo is expected to grow.
- **Postgres (Prisma) instead of memory or a JSON file.** Vercel Functions
  share no memory and have no writable disk, so neither option survives
  between requests. Products and orders live in Postgres; payment status is
  still read from Stripe on every order page load.
- **Order URLs use our own random order id**, not the PaymentIntent id, so
  Stripe ids never appear in a link.

## Production notes

- **Price changes:** the demo always charges the price re-read at checkout.
  A real store would show the old and new price and ask the buyer to accept
  before authorizing.
- **Holds expire:** card authorizations last about 7 days. The supplier must
  confirm before then, or the order needs a new authorization.
- **Webhooks:** production should listen for `payment_intent.*` events
  instead of reading Stripe on page load.
- **Abandoned checkouts:** each checkout load creates a PaymentIntent; a real
  store would reuse it per session or cancel stale ones.

## What did not work

- **Card scrollbar in ChatGPT.** The first version showed an inner scrollbar;
  shorter photos and a hidden document scrollbar fixed it.
- **Claude picking web search** over the connector for the plain prompt (see
  above).
- **Not tested:** Gemini, and Apple Pay or Google Pay on a device. The domain
  is registered in Stripe for wallets; Card and Link were tested.
