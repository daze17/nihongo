# 0004. One oRPC contract on shared zod schemas

- **Status:** Accepted
- **Decided:** 2026-10-25 (commit `f17d654`)
- **Source:** `PLAN.md`, step 7b′; commit `f17d654`

## Context

The API originally used `@nestjs/swagger` decorators, a `ZodValidationPipe` and Nest URI versioning. Each endpoint's shape was described in more than one place, and two clients need those shapes: the Flutter app (Dart) and a future admin web app (TypeScript). The move was made deliberately early, while only three endpoints existed.

## Decision

`packages/schema` (zod) is the source of truth for data shapes. `packages/contract` declares every endpoint's path, input and output with oRPC. The backend implements the contract with `@orpc/nest` and `@Implement`. OpenAPI is generated from the contract, and the Dart client is generated from that. The admin app will import the contract directly for a typed client. The `/v1` prefix lives in the contract paths, and every error is returned as RFC 9457 `application/problem+json`.

## Alternatives considered

- **Keep `@nestjs/swagger` with a validation pipe:** this was the previous setup and was removed.
- Other options (tRPC, ts-rest, hand-written OpenAPI) are not recorded.

## Consequences

- An endpoint is defined once; a change starts in `packages/contract`.
- The Dart client is generated and must never be edited by hand.
- oRPC 1.16 lacks some plugins the 2.x beta has. There is no Rethrow plugin, so problem+json is produced through `sendResponseInterceptors`. There is no Request Limit plugin, so body size is capped by Nest's JSON body parser at 100 kb.
- Guards and pipes run only over HTTP, not in `call()` unit tests, so auth behaviour needs e2e tests.
- Health endpoints stay plain Nest controllers, outside the contract.
