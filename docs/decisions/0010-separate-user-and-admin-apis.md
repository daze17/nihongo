# 0010. Separate APIs for the mobile app and the admin web app

- **Status:** Accepted, admin API not yet built
- **Decided:** 2026-10-25 (commit `f17d654`)
- **Source:** `README.md`, "Backend layers"; commit `f17d654`

## Context

Learners use the mobile app; teachers and administrators will use a web app with different permissions and a different release rhythm.

## Decision

The API the mobile app calls lives in `apps/backend/user`. A second API, `apps/backend/admin`, will serve the admin and teacher web app with its own guards and its own deploy. Both share `packages/contract`, `packages/db` and `packages/schema`.

## Alternatives considered

- **One API with role-based guards** is the implied alternative; the reasons for rejecting it are not recorded.

## Consequences

- Admin-only endpoints are never exposed on the public mobile API.
- Two services to deploy and monitor once the admin API exists.
- Shared packages keep the two from drifting apart on data shapes.
