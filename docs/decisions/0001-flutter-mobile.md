# 0001. Flutter for the mobile app

- **Status:** Accepted
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, section 0 "Stack decisions"

## Context

The app must ship on iOS and Android, built by one developer. It needs custom drawing for kanji stroke tracing and polished animations for lesson feedback.

## Decision

Build the mobile app in Flutter (Dart 3), with Riverpod for state and go_router for routing.

## Alternatives considered

Not recorded. Add them here if you remember what else was on the table.

## Consequences

- One codebase covers both stores.
- The app cannot import the TypeScript packages, so API types reach it through a generated Dart client (see [0004](0004-orpc-contract-and-shared-schemas.md)).
- Flutter tasks are wrapped in `apps/mobile/package.json` scripts so Turborepo can run them.
- CI needs a macOS runner for the Flutter checks.
