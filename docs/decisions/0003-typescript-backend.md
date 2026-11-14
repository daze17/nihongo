# 0003. Own TypeScript backend: NestJS, Drizzle and Postgres

- **Status:** Accepted
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, "Backend architecture"

## Context

The app needs accounts, sync and content delivery. The content pipeline and the zod schemas were already written in TypeScript before the backend was chosen.

## Decision

Build and own the backend as a NestJS API with Drizzle ORM on Postgres 16.

## Alternatives considered

- **Supabase:** fastest to start, but the result is shaped by the vendor.
- **Go:** cheapest to run.
- **Java / Spring:** the most battle-tested.
- **C++:** no fit.

TypeScript won because one zod definition can drive the lesson JSON, the database seed, the API DTOs and the generated Dart client.

## Consequences

- One language across the content pipeline, schemas, database layer and API.
- Auth, sync and jobs have to be built and operated by hand, which a backend-as-a-service would have provided.
- Runtime cost is higher than Go would be; accepted at this scale.
