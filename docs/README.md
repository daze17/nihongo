# Documentation

What exists and what is still to write. Tick items as they land.

## Diagrams

- [x] Infrastructure diagram: [infrastructure.drawio](infrastructure.drawio) (pages: Production, Local dev and CI)
- [x] Data diagrams: [data.drawio](data.drawio) (pages: Database (ER), Sign-in flow, Sync flow (planned))

## Workflow documentation

| #   | Document                                              | Status                  | What it covers                                                                                          |
| --- | ----------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | [Runbooks](runbooks.md)                               | Done                    | Exact steps for rare tasks: deploy, rollback, migrations, restore, secret rotation, mobile release      |
| 2   | [Environment and secrets inventory](environment.md)   | Done                    | Every variable in `.env.example`: purpose, where the real value lives per environment, who issues it    |
| 3   | [Accounts and services list](services.md)             | Draft, owner to fill in | Auth0, Fly.io, Neon, Cloudflare, Sentry, Azure, Apple Developer, Google Play: owner account, plan, cost |
| 4   | [Decision records (ADRs)](decisions/README.md)        | Done                    | One short file per significant choice: context, decision, rejected alternatives                         |
| 5   | [Release and branching workflow](release-workflow.md) | Done                    | Branch to production: CI checks, deploy trigger, version numbering, API and app compatibility           |
| 6   | [Data documentation](data.md)                         | Done                    | ER diagram, sequence diagrams for the sync flow and the Auth0 login flow                                |
| 7   | API reference                                         | Generated               | Served at `/docs` in dev; `pnpm --filter @repo/contract openapi` writes the OpenAPI file                |
| 8   | Onboarding                                            | In README               | [Getting started](../README.md#getting-started); still needs a test on a clean machine                  |

## Conventions

- Everything lives in `docs/` as Markdown, versioned with the code it describes.
- Secrets are documented by name and location only, never by value.
- A runbook step that has not been executed for real is marked **Unverified**. Remove the mark the first time it works, and fix the step if it did not.
