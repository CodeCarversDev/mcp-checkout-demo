# Security policy

This demo runs a payment flow, in Stripe test mode only, so we treat security
reports as a priority even though no real money moves.

## Reporting a vulnerability

Report privately through GitHub: **Security → Report a vulnerability** in
this repository. Do not open an issue, pull request or discussion about a
security problem.

Include:

- what you found and why it matters;
- steps to reproduce, with the affected route, tool or file;
- the MCP client and version you used, if relevant;
- the time of your requests in UTC.

Leave out API keys, tokens and card details. If your report needs them, say
so and we will arrange a safe way to share them.

## Scope

In scope:

- the MCP endpoint at `/mcp` and the `search_products` tool;
- the card served as a `ui://` resource, including the links it opens;
- the checkout and order pages: creating, confirming, capturing or cancelling
  a PaymentIntent for an order that is not yours, or for a price or stock that
  skipped the re-check;
- leaks of Stripe keys, client secrets or any other credential;
- documentation or examples here that would put a user at risk if followed.

Out of scope:

- vulnerabilities in MCP clients or in Stripe; report those to their vendors;
- denial of service, spam, social engineering and physical attacks;
- findings with no demonstrated security impact, such as a missing header on
  its own;
- behavior that is part of the demo by design (see below).

## By design

- **The order link is the key.** There is no login. Whoever has an order link
  can confirm or decline that order, standing in for the supplier, as the
  order page says. Order ids are random (cuid2) and cannot be guessed. Using a
  link you were given is expected; guessing or listing other people's order
  ids is in scope.
- **No authentication on `/mcp`.** The tool is read-only and returns only the
  public sample catalog, so the connector can be added in one step.

## Testing rules

- Use Stripe test mode and test cards only. Never enter a real card.
- Prefer your own deployment ([docs/deploy.md](docs/deploy.md)). On the live
  demo, test by hand only: no automated scanners or load tests.
- Do not access, change or keep data that is not yours.
- Do not degrade the service for other users.

## Supported versions

Fixes land on the `main` branch and the live demo. If you run your own
deployment, update it from `main`.
