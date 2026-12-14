# Contributing

Thanks for helping improve the MCP checkout demo. It is a working example of
product search and checkout inside Claude and ChatGPT, so changes should keep
it small and easy to follow.

## What we accept

| Change                                                          | How                                                 |
| --------------------------------------------------------------- | --------------------------------------------------- |
| Typos, broken links, unclear steps                              | Pull request                                        |
| A bug fix                                                       | Pull request with a test that fails without the fix |
| An MCP client (app) you got working that NOTES.md does not list | Issue with the client name and version              |
| A feature request                                               | Issue                                               |
| A security problem                                              | Never an issue: follow [SECURITY.md](SECURITY.md)   |

## Reporting a bug

Include:

- the MCP client and its version, or the browser and operating system;
- the tool or route you used and the error or unexpected result;
- the approximate time in UTC;
- what you expected to happen.

Leave out API keys, client secrets and card details. Use Stripe test cards
only.

## Pull requests

- Keep each pull request small and about one thing, and explain why in its
  description.
- Write code, comments and docs in English.
- Run `pnpm install`, then `pnpm format` and `pnpm check`, before you open
  the pull request. Setup: [docs/setup.md](docs/setup.md).
- Use [Conventional Commits](https://www.conventionalcommits.org) for commit
  messages, such as `fix(checkout): …`.
- Stripe stays in test mode. Keys come from environment variables; never
  commit them.

## Code rules

- **Layers:** routes only delegate; services hold all logic and validation and
  throw `AppError`s; repositories only touch Prisma; each provider wraps one
  external system. See [architecture](docs/architecture.md#code-layout).
- **Injection:** use an explicit `@Inject(Class)`. tsx and Vitest do not emit
  decorator metadata.
- **Validators** only validate; defaults and derived values belong in
  `src/config` or a service.
- **Generated code:** `src/generated` comes from `prisma generate`; never edit
  or commit it.
- **Schema changes:** edit `prisma/schema.prisma`, run `pnpm db:migrate` and
  commit the migration.
- **Tests:** unit tests go in `test/unit`, with fakes from `test/support`.
- **Keep these:** the text fallback next to the card, the split between
  authorize and capture, the price and stock re-check before payment, and a
  plain, factual tool description.

By submitting a contribution you agree that it is licensed under the MIT
License in [LICENSE](LICENSE).
