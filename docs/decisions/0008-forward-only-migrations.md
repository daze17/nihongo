# 0008. Forward-only, reviewed SQL migrations

- **Status:** Accepted
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, "Working rules"

## Context

Schema changes are the riskiest routine change to a production system, and Drizzle Kit offers a shortcut (`drizzle-kit push`) that alters a database with no file to review.

## Decision

Every schema change is a generated SQL file in `packages/db/migrations`, committed and reviewed. Migrations only go forward. `drizzle-kit push` is never run against production.

## Alternatives considered

Not recorded. Add them here if you remember what else was on the table.

## Consequences

- The exact SQL that will run is visible in the diff.
- There is no automatic undo; reverting means writing a new migration.
- A code rollback leaves the schema migrated, so migrations must stay compatible with the previous release.
