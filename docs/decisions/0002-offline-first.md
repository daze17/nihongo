# 0002. Offline-first: lessons and scheduling run on the device

- **Status:** Accepted
- **Decided:** Before 2026-10-24 (first commit); exact date not recorded
- **Source:** `PLAN.md`, "Backend architecture" principles and working rules

## Context

Learners study on phones with unreliable connectivity. A lesson that fails because the network or the backend is down loses the learner's session.

## Decision

The lesson engine and the FSRS spaced-repetition scheduler run on the device against a local Drift (SQLite) database. Lesson content is bundled or cached locally. The API stores progress snapshots and per-item review state for sync, and is never on the path of a lesson.

## Alternatives considered

Not recorded. Add them here if you remember what else was on the table.

## Consequences

- A backend outage never blocks a lesson.
- Progress must be merged between devices, which needs explicit conflict rules. The plan is last-write-wins by `updated_at` for progress and reviews, `max()` for XP and streak, and union for achievements.
- Sync calls must be idempotent, because the app retries.
- Guest use without an account is possible; guest progress has to be merged into the account at first sign-in.
- Old app versions keep working offline for a long time, so the API has to stay compatible with them (see [release-workflow.md](../release-workflow.md)).
