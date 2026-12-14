# MCP checkout demo

Search for products and pay for them without leaving Claude or ChatGPT.

Add this server to Claude or ChatGPT as a connector and ask for something like
"a waterproof jacket under $150". The results show up in the chat as a card
with a Buy button. Buy opens a checkout page where Stripe **authorizes** the
payment: the amount is held on the card, but nothing is charged. The payment
is **captured** (charged) only when the supplier confirms the order, and the
hold is released if the supplier declines.

The store is a sample catalog of 14 outdoor and travel products. Stripe runs
in **test mode only**: no real card is charged, and the server will not start
with a live key.

> **Status:** tested in Claude (web) and ChatGPT, from the search to a
> captured test payment. Gemini is not tested. Details in [NOTES.md](NOTES.md).

## Try the live demo

Add `https://mcp-checkout.demo.codecarvers.dev/mcp` as a custom connector in
Claude or as a custom MCP server in ChatGPT, with no authentication. Then ask:
"find a waterproof jacket under $150". The steps for each client are in
[NOTES.md](NOTES.md). Pay with the test card `4242 4242 4242 4242`, any future
date and any CVC.

## Run it locally

Follow [docs/setup.md](docs/setup.md): requirements, install, database, test
cards and troubleshooting.

## Docs

- [Setup](docs/setup.md): run it on your machine.
- [Architecture](docs/architecture.md): the flow, the tool contract, the card,
  the checkout, the data and the code layout.
- [Deploy](docs/deploy.md): any Node host or Vercel, the database, Stripe and
  how to check the deploy.
- [NOTES.md](NOTES.md): adding the connector in Claude and ChatGPT, Gemini,
  deviations and production notes.
- [server.json](server.json): the server's manifest for the MCP Registry.
- [llms.txt](llms.txt): how an AI agent can use the demo, also served at
  `/llms.txt` on the server.
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Image credits](docs/image-credits.md)

## License

[MIT](LICENSE)
