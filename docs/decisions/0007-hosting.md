# 0007. Portable hosting: Docker on Fly.io, Neon Postgres, Cloudflare R2

- **Status:** Accepted, not yet implemented
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, stack table, "Backend architecture" and step 7e

## Context

One developer operates everything. The setup should be cheap, need little attention, and not lock the project to one provider.

## Decision

- The API ships as a Docker image, run as two instances on Fly.io.
- The database is the only managed piece: Postgres on Neon, for backups, point-in-time restore and branching.
- Audio files live in Cloudflare R2, which is S3-compatible; MinIO stands in for it locally.
- Background jobs start as `@nestjs/schedule` cron, moving to BullMQ on Redis when they need retries or visibility.

## Alternatives considered

- **Supabase** as an all-in-one platform was rejected with the backend choice (see [0003](0003-typescript-backend.md)).
- **A VPS or Kubernetes** is kept open as a later move, which the Docker image allows without code changes.
- Other hosts (AWS, Render, Railway) are not recorded.

## Consequences

- Moving provider means changing a connection string or deploying the same image elsewhere.
- R2 has no egress fees, which matters for streamed audio.
- With two instances, cron jobs need leader election; the plan uses a Postgres advisory lock.
- Migrations must be safe while old and new code run side by side (see [runbooks.md](../runbooks.md#keep-migrations-safe-for-a-rolling-deploy)).
- None of this is set up yet, so the decision is untested in practice.
