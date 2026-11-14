# Release and branching workflow

How a change travels from an idea to production, for the API and for the mobile app.

**Status.** Branching and CI describe the repo as it is. Everything from "Releasing the API" onward is the intended process from `PLAN.md`: there is no deploy workflow, no production environment and no store release yet. Those sections are marked **Intended**. For the exact commands, see [runbooks.md](runbooks.md).

## Overview

```mermaid
flowchart LR
    B[Feature branch] -->|pull request| CI{CI green?}
    CI -->|no| B
    CI -->|yes| M[main]
    M -->|tag api-v*| API[Deploy API to Fly.io]
    M -->|tag mobile-v*| APP[Build and upload to stores]
```

`main` is always releasable. A merge to `main` does not release anything by itself; a tag does.

## Branching

- One branch per phase or feature, named `feat/<short-description>`, for example `feat/orpc-repositories-backend-user`.
- Open a pull request to `main`, even when working alone. It gives you the CI run and a reviewable diff.
- Merge only when CI is green.
- Delete the branch after merging.

Recommended and not yet confirmed as configured: protect `main` in the GitHub repository settings so that it requires the three CI jobs to pass and blocks force pushes.

## What CI checks

`.github/workflows/ci.yml` runs on every pull request and every push to `main`. A newer push to the same branch cancels the run in progress.

| Job                   | Checks                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| `check`               | Prettier and `dart format`, then lint, typecheck and unit tests for every package and the Flutter app |
| `backend-user-e2e`    | API end-to-end tests against a real Postgres 16                                                       |
| `backend-user-docker` | The production Docker image builds (it is not pushed anywhere)                                        |

CI does not check that migrations are safe for a rolling deploy, or that an API change is compatible with released app versions. Those are review steps; see "Compatibility rules" below.

## Before you merge

- [ ] An API change started in `packages/contract`, not in a controller.
- [ ] A schema change includes its generated migration and the `migrations/meta` files, and you have read the SQL.
- [ ] A new environment variable is in `schema.ts`, `.env.example` and [environment.md](environment.md).
- [ ] A choice that is expensive to reverse has a [decision record](decisions/README.md).
- [ ] The change works with the app version currently in the stores, once there is one.

## Versioning

The API and the app are versioned and released independently.

| Thing          | Version lives in                                  | Tag format               | Example         |
| -------------- | ------------------------------------------------- | ------------------------ | --------------- |
| API            | The git tag                                       | `api-vX.Y.Z`             | `api-v0.3.0`    |
| Mobile app     | `version` in `apps/mobile/pubspec.yaml`           | `mobile-vX.Y.Z`          | `mobile-v1.0.1` |
| API contract   | The path prefix in `packages/contract`            | `/v1`                    |                 |
| Lesson content | The content manifest (`GET /v1/content/manifest`) | A content version number |                 |

The `api-v*` tag format comes from `PLAN.md`. The `mobile-v*` format is a proposal made in these docs; change it here if you pick another.

For the API, raise the patch number for fixes, the minor number for new endpoints or fields, and the major number only together with a new contract prefix such as `/v2`.

For the app, `pubspec.yaml` uses `name+build`, for example `1.0.1+2`. The build number after the `+` must increase with every upload to either store, even when the name stays the same.

## Compatibility rules

A released app build cannot be recalled, and because the app is offline-first, people keep using old builds for a long time. The API must therefore keep working for every app version still in use.

Within `/v1`:

- **Allowed:** adding an endpoint, adding an optional input field, adding an output field.
- **Not allowed:** removing or renaming a field or endpoint, changing a field's type or meaning, making an optional input required.
- **To make a breaking change:** add the new shape beside the old one, ship an app version that uses it, wait until the old versions are out of use, then remove the old shape. If that is not possible, add a `/v2` procedure and keep `/v1` running.

Order of release when a feature needs both sides: **deploy the API first, then release the app.** The reverse leaves a new app talking to an API that lacks the endpoint.

Database migrations follow the same idea one layer down; see [Keep migrations safe for a rolling deploy](runbooks.md#keep-migrations-safe-for-a-rolling-deploy).

Not built yet, and worth deciding before the first public release: a minimum supported app version that the API can report, so that very old builds can be told to update.

## Releasing the API (Intended)

1. `main` is green.
2. Tag the commit `api-vX.Y.Z` and push the tag.
3. The planned `deploy-api.yml` workflow runs the tests, builds the image, runs `fly deploy`, and applies migrations as the release command.
4. Verify `/health`, `fly status` and Sentry.
5. If it is bad, [roll back](runbooks.md#5-roll-back-the-api).

Until the workflow exists, steps 2 and 3 are a manual `fly deploy`.

## Releasing the mobile app (Intended)

1. The API that this version needs is already deployed.
2. Bump `version` in `pubspec.yaml` and merge that to `main`.
3. Build for both platforms and upload: TestFlight for iOS, the internal testing track for Android.
4. Test the store builds on real devices: sign-in, one lesson, one sync.
5. Promote to production in each store, then tag the commit `mobile-vX.Y.Z`.

The plan is to automate steps 3 and 5 with Fastlane lanes triggered by the tag in GitHub Actions.

Store review takes from hours to days, so a mobile fix is never immediate. Prefer fixing on the API side when a problem can be solved there.

## Releasing content

Lesson content is built by `packages/content` and reaches devices in two ways: bundled into the app as JSON assets, and served by the API, where the app compares the manifest's content version and re-imports when it changes.

The rule from `PLAN.md` is that content changes never require Dart changes. A content update that follows the existing schema can therefore ship through the API without an app release. A content change that needs a schema change is a normal feature release of both sides.

## Hotfixes

1. Branch from `main`, fix, open a pull request, wait for CI.
2. Merge, then tag a patch version.
3. For the API, this is minutes. For the app, it is a new store submission; ask for an expedited review only for a serious problem.

There are no long-lived release branches. If `main` ever contains unreleased work that must not ship with a hotfix, branch from the last release tag instead, and merge the fix back to `main` afterwards.
