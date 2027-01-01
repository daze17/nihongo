# Data documentation

What the database holds, how the tables relate, and the two flows that read and write user data.

The diagrams are in [data.drawio](data.drawio), which has three pages. Open it at https://app.diagrams.net or with the "Draw.io Integration" extension in VS Code.

| Page                | Shows                                              | Based on                                           |
| ------------------- | -------------------------------------------------- | -------------------------------------------------- |
| Database (ER)       | All 13 tables, keys, relations and indexes         | `packages/db/src/schema`, as built                 |
| Sign-in flow        | Sequence from tapping "Sign in" to the `users` row | The auth and user modules, as built                |
| Sync flow (planned) | Sequence of a progress sync and its conflict rules | `PLAN.md` step 6d; the endpoint does not exist yet |

The source of truth for the schema is the Drizzle code in `packages/db/src/schema`. When a migration changes a table, update the ER page and the tables below in the same pull request.

## Tables

### Users

| Table   | One row per | Notes                                                                                                                                              |
| ------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users` | App user    | Created the first time a valid Auth0 token reaches `GET /v1/me`. `auth0_sub` is the Auth0 user id and is unique. `deleted_at` marks a soft delete. |

### User data

These tables mirror what the app keeps in its local SQLite database. Every one references `users.id` with `ON DELETE CASCADE`, so deleting a user row removes all of that user's data.

| Table                   | Primary key                 | One row per             | Notes                                                                              |
| ----------------------- | --------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| `user_stats`            | `user_id`                   | User                    | XP, streak, hearts, gems. `timezone` is an IANA zone for the nightly streak audit. |
| `lesson_progress`       | `user_id`, `lesson_id`      | User and lesson         | Completion time, best accuracy, attempts.                                          |
| `item_reviews`          | `user_id`, `item_id`        | User and learnable item | FSRS scheduling state. The scheduler runs on the device; this is the synced copy.  |
| `achievements_unlocked` | `user_id`, `achievement_id` | User and achievement    |                                                                                    |
| `sync_log`              | `user_id`, `device_id`      | User and device         | When that device last synced.                                                      |

### Content

Read-only to clients and filled by the content pipeline. Each row stores the full validated JSON in `payload`, so the shape is owned by `packages/schema`; a few fields are pulled out into columns for querying.

| Table              | Extra columns             | Notes                                                                                         |
| ------------------ | ------------------------- | --------------------------------------------------------------------------------------------- |
| `kana`             | `script`                  |                                                                                               |
| `kanji`            | `jlpt`                    |                                                                                               |
| `vocab`            | `jlpt`                    | Holds the course's reading-practice words (kana only) for now.                                |
| `sentences`        |                           |                                                                                               |
| `units`            | `position`                | Ordering of units in the course.                                                              |
| `lessons`          | `unit_id`, `position`     | Ordering of lessons inside a unit.                                                            |
| `content_manifest` | `version`, `published_at` | A single row. The app compares `version` with its own and re-imports content when it changes. |

## Relations

Enforced by Postgres:

- `users` to `user_stats`: one to one. The row is created with the account at registration. `timezone` stays `UTC` until sync sets it.
- `users` to `lesson_progress`, `item_reviews`, `achievements_unlocked` and `sync_log`: one to many.

Logical only, with no foreign key:

- `lessons.unit_id` refers to `units.id`.
- `lesson_progress.lesson_id` refers to `lessons.id`.
- `item_reviews.item_id` refers to a row in `kana`, `kanji`, `vocab` or `sentences`, chosen by `item_reviews.item_type`.
- `achievements_unlocked.achievement_id` refers to an achievement defined outside the database.

The missing foreign keys from user data to content mean a content row can be removed or renamed while user rows still point at it. Keep content ids stable once published, and treat an id that no longer resolves as something the app must tolerate.

## Indexes

| Index                              | Columns                 | Serves                                 |
| ---------------------------------- | ----------------------- | -------------------------------------- |
| `item_reviews_user_due_idx`        | `user_id`, `due`        | Finding a user's items that are due    |
| `item_reviews_user_updated_idx`    | `user_id`, `updated_at` | Sync: rows changed since the last sync |
| `lesson_progress_user_updated_idx` | `user_id`, `updated_at` | Sync: rows changed since the last sync |

## Conventions

- Column names are `snake_case` in Postgres and `camelCase` in TypeScript; Drizzle maps between them.
- Timestamps are `timestamp with time zone`.
- `updated_at` is set by the application on every update (Drizzle `$onUpdate`), not by a database trigger. An update made with raw SQL will not change it, which matters because sync relies on it.
- User ids are UUIDs generated by Postgres. Content ids are text ids assigned by the content pipeline.

## Sign-in flow

Page 2 of the diagram. In short:

1. The app opens Auth0 Universal Login, and the learner authenticates with Google, Facebook, Apple or email.
2. A Post-Login Action in Auth0 adds email, name and picture to the access token as namespaced claims.
3. The app receives an access token and a refresh token; `auth0_flutter` stores and refreshes them.
4. The app calls `POST /v1/auth/register` (sign-up) or `POST /v1/auth/login` with the access token.
5. The API verifies the token's signature against Auth0's published keys, and checks the issuer and audience.
6. The API inserts (register) or updates (login) the `users` row for that `auth0_sub` and returns the profile.
7. If the email is not verified yet, the API emails a 6-digit code and the app keeps the learner on the code screen until `POST /v1/auth/email/verify` accepts it. See [decision 0011](decisions/0011-own-email-verification.md).

Failure cases: `401` for a missing or invalid token, `403` when the account was deleted, and `503` when the API has no Auth0 settings, in which case the app stays in guest mode.

## Sync flow (planned)

Page 3 of the diagram. This is the design in `PLAN.md`; no sync endpoint exists yet, so revise the page when it is built.

1. The app writes every change to its local database first. A lesson never waits for the network.
2. On login, app resume, lesson completion and review completion, the app sends its changes and the time of its last sync.
3. The API applies them in one transaction, then returns the rows that changed on the server since that time.
4. The app applies the server's changes and stores the new sync time.

Conflict rules:

| Data                              | Rule                             |
| --------------------------------- | -------------------------------- |
| `lesson_progress`, `item_reviews` | Last write wins, by `updated_at` |
| `user_stats` XP and streak        | The larger value wins            |
| `achievements_unlocked`           | Union of both sides              |

Replaying the same push must change nothing, because the app retries after failures.

How `sync_log` is used is not spelled out in the plan. From its columns, it records when each device last synced; confirm this when the endpoint is written.
