# 0009. One Turborepo and pnpm monorepo, including the Flutter app

- **Status:** Accepted
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, stack table

## Context

The project has a Flutter app, a TypeScript API, a content pipeline and shared schemas that change together.

## Decision

Keep everything in one repository managed by pnpm workspaces and Turborepo. The Flutter app takes part through `package.json` scripts that call `flutter` and `dart`.

## Alternatives considered

Not recorded. Add them here if you remember what else was on the table.

## Consequences

- One command (`pnpm turbo run lint typecheck test`) checks everything, with caching.
- A change that spans schema, API and app is one pull request.
- Turborepo does not understand Dart dependencies, so the app appears as a standalone node in the task graph and is not rebuilt automatically when the contract changes.
- The Docker build uses the whole repository as its context.
