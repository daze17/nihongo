# 0005. Controller, service, repository layering enforced by lint

- **Status:** Accepted
- **Decided:** 2026-10-25 (commit `f17d654`)
- **Source:** `README.md`, "Backend layers"; commit `f17d654`

## Context

Without a rule, database queries spread into controllers and services, which makes business rules hard to test and transactions hard to reason about.

## Decision

Three layers with one direction of dependency:

- **Controller** implements the oRPC contract and calls a service. No logic.
- **Service** holds business rules and throws `ORPCError`. It never touches the database.
- **Repository** (`*.repository.ts`) is the only code that imports Drizzle, and returns plain rows.

Each repository method takes an optional transaction, and services combine calls with `TransactionManager.run()`. ESLint fails the build if `drizzle-orm` or the database injector is imported outside a repository.

## Alternatives considered

Not recorded. Add them here if you remember what else was on the table.

## Consequences

- Services can be unit tested with fake repositories.
- The rule is checked by `pnpm lint`, so it cannot erode silently.
- A simple read endpoint still needs three files.
