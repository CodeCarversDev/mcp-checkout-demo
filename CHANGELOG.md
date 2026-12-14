# Changelog

Changes to the MCP server's tool, the card, the checkout and this
documentation, newest first. The server reports its version in
`serverInfo.version`; an entry names that version when it changed.

## Version 0.1.0: 2026-12-14

- `search_products` searches a sample catalog of 14 physical products by
  keywords, with an optional all-in price cap and a `limit` of 1 to 5
  (default 3). It is read-only. See [architecture](docs/architecture.md).
- Results show as an in-chat card (MCP Apps) with photo, all-in price, stock
  and Buy, and as a numbered text list for clients without cards.
- Buy opens a checkout that re-checks price and stock, then authorizes a
  Stripe test-mode payment with manual capture. Out of stock takes no payment.
- The order page reads the payment from Stripe. The supplier's confirmation
  captures it; a decline cancels it and releases the hold.
- Tested in Claude (web) and ChatGPT, from the search to a captured test
  payment. Gemini is not tested. See [NOTES.md](NOTES.md).
- Guides for [local setup](docs/setup.md) and [deploy](docs/deploy.md), and
  a [server.json](server.json) manifest for the MCP Registry.
- `/llms.txt` tells an AI agent how to use the demo: the MCP endpoint,
  `search_products`, the checkout and the test card. The repository holds the
  same text for the live demo in [llms.txt](llms.txt).
