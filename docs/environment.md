# Environment and secrets inventory

Every configuration value the project uses: what it is for, whether it is secret, and where the real value lives in each environment. Names and locations only; never write a real secret value in this file.

**Status.** The local column describes what works today. The production column follows `PLAN.md` (Fly.io, Neon, Cloudflare R2), which is not set up yet, so treat it as the intended home for each value.

## Where values live

| Environment    | Store                                               | How it gets there                                                       |
| -------------- | --------------------------------------------------- | ----------------------------------------------------------------------- |
| Local backend  | `.env` at the repo root (git-ignored)               | `cp .env.example .env`; the defaults match `docker-compose.yml`         |
| Local mobile   | `apps/mobile/config/dev.json` (git-ignored)         | Copy `dev.example.json` and fill it in                                  |
| CI             | Written inline in `.github/workflows/ci.yml`        | Only throwaway test values; no GitHub secrets are used today            |
| Production API | Fly.io secrets (planned)                            | `fly secrets set NAME='value'`                                          |
| CI deploy      | GitHub Actions secrets (planned)                    | Repo settings → Secrets and variables → Actions                         |
| Mobile release | `apps/mobile/config/prod.json` (does not exist yet) | Passed with `--dart-define-from-file`; values are compiled into the app |

The API validates its environment at startup with the zod schema in `apps/backend/user/src/config/schema.ts`. A missing or malformed required value stops the process with a readable error.

## Backend API variables

"Read today" means the variable is in the config schema and the API actually uses it.

| Variable                | Purpose                                            | Secret            | Required                      | Local value                                          | Production source                        | Read today |
| ----------------------- | -------------------------------------------------- | ----------------- | ----------------------------- | ---------------------------------------------------- | ---------------------------------------- | ---------- |
| `APP_ENV`               | `development`, `test` or `production`              | No                | No, defaults to `development` | `development`                                        | Set to `production` in the Dockerfile    | Yes        |
| `APP_PORT`              | Port the API listens on                            | No                | No, defaults to `3000`        | `3000`                                               | `8080`, set in the Dockerfile            | Yes        |
| `LOG_LEVEL`             | `fatal` to `trace`                                 | No                | No, defaults to `info`        | `info`                                               | Fly.io secret or `fly.toml` env          | Yes        |
| `CORS_ORIGINS`          | Comma-separated list of allowed browser origins    | No                | No, defaults to none          | Empty                                                | Fly.io secret or `fly.toml` env          | Yes        |
| `DATABASE_URL`          | Postgres connection string, including the password | Yes               | Yes                           | Compose Postgres on `localhost:5432`                 | Neon connection string                   | Yes        |
| `DATABASE_POOL_MAX`     | Maximum connections in the pool                    | No                | No, defaults to `10`          | Not set                                              | Tune to the Neon plan's limit            | Yes        |
| `AUTH0_DOMAIN`          | Auth0 tenant host, no scheme                       | No                | In production only            | Empty, which disables sign-in (`/v1/me` answers 503) | Auth0 tenant settings                    | Yes        |
| `AUTH0_AUDIENCE`        | Identifier of the Auth0 API                        | No                | In production only            | `https://api.nihongo.app`                            | Auth0 → APIs                             | Yes        |
| `REDIS_URL`             | Redis for the BullMQ job queues                    | Yes in production | In production only            | Compose Redis on `localhost:6380`                    | To be decided                            | Yes        |
| `EMAIL_FROM`            | Sender of every email                              | No                | No, has a default             | `Nihongo <no-reply@nihongo.app>`                     | An address on the domain verified in SES | Yes        |
| `SMTP_HOST`             | SMTP server, used outside production               | No                | No, defaults to `localhost`   | Mailpit from Compose                                 | Not used                                 | Yes        |
| `SMTP_PORT`             | SMTP port, used outside production                 | No                | No, defaults to `1025`        | `1025`                                               | Not used                                 | Yes        |
| `SES_REGION`            | Amazon SES region                                  | No                | In production only            | Empty                                                | AWS, e.g. `ap-northeast-1`               | Yes        |
| `SES_ACCESS_KEY_ID`     | IAM user allowed only `ses:SendEmail`              | Yes               | In production only            | Empty                                                | AWS IAM                                  | Yes        |
| `SES_SECRET_ACCESS_KEY` | Secret of that IAM user                            | Yes               | In production only            | Empty                                                | AWS IAM                                  | Yes        |
| `S3_ENDPOINT`           | S3-compatible endpoint                             | No                | Not yet                       | MinIO on `localhost:9000`                            | Cloudflare R2 account endpoint           | No         |
| `S3_REGION`             | Region; R2 uses `auto`                             | No                | Not yet                       | `auto`                                               | `auto`                                   | No         |
| `S3_BUCKET`             | Media bucket name                                  | No                | Not yet                       | `nihongo-media`                                      | `nihongo-media`                          | No         |
| `S3_ACCESS_KEY_ID`      | Storage access key                                 | Yes               | Not yet                       | MinIO root user from `docker-compose.yml`            | Cloudflare R2 API token                  | No         |
| `S3_SECRET_ACCESS_KEY`  | Storage secret key                                 | Yes               | Not yet                       | MinIO root password from `docker-compose.yml`        | Cloudflare R2 API token                  | No         |
| `S3_PUBLIC_BASE_URL`    | Public URL prefix for media files                  | No                | Not yet                       | MinIO bucket URL                                     | R2 custom domain                         | No         |
| `SENTRY_DSN`            | Error reporting endpoint                           | Low sensitivity   | Not yet                       | Empty                                                | Sentry project → Client keys             | No         |

`DATABASE_URL` is also read directly by `pnpm db:migrate`, `pnpm db:seed` and Drizzle Kit (`packages/db`).

## Mobile app build-time values

These are passed to Flutter with `--dart-define` or `--dart-define-from-file` and compiled into the app. Anyone can extract them from a release build, so nothing here may be a secret.

| Key               | Purpose                                               | Secret | Source                                                                          |
| ----------------- | ----------------------------------------------------- | ------ | ------------------------------------------------------------------------------- |
| `AUTH0_DOMAIN`    | Auth0 tenant host; also used for the Android callback | No     | Auth0 tenant settings                                                           |
| `AUTH0_CLIENT_ID` | Client ID of the Auth0 Native application             | No     | Auth0 → Applications                                                            |
| `AUTH0_AUDIENCE`  | Must match the backend's `AUTH0_AUDIENCE`             | No     | Auth0 → APIs                                                                    |
| `API_BASE_URL`    | Base URL of the user backend, no trailing slash       | No     | `http://localhost:3000` locally; `http://10.0.2.2:3000` on the Android emulator |
| `START_ROUTE`     | Dev shortcut that opens a screen directly             | No     | Passed by hand, for example `--dart-define=START_ROUTE=/pass`                   |

Without the Auth0 keys the app runs in guest mode.

## CI values

| Where                  | Value                                   | Notes                                                                                 |
| ---------------------- | --------------------------------------- | ------------------------------------------------------------------------------------- |
| `backend-user-e2e` job | `DATABASE_URL` for the Postgres service | Throwaway credentials for a container that lives one job                              |
| Local and CI e2e tests | `TEST_DATABASE_URL`                     | A constant in `apps/backend/user/test/constants.ts`; uses the database `nihongo_test` |

## Secrets that will be needed later

None of these exist yet. Add each to the tables above when it is created.

| Secret                                                  | Needed for                                 | Will live in                                                            |
| ------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| `FLY_API_TOKEN`                                         | Deploying from GitHub Actions              | GitHub Actions secret                                                   |
| Auth0 Management API credentials                        | Deleting the Auth0 user on `DELETE /v1/me` | Fly.io secrets                                                          |
| Azure Speech key and region                             | Generating audio in the content build      | Local `.env`, or GitHub Actions secret if run in CI                     |
| Apple signing certificate and App Store Connect API key | iOS release                                | Keychain locally; GitHub Actions secrets for automated releases         |
| Android upload keystore and passwords                   | Android release                            | Outside the repo locally; GitHub Actions secrets for automated releases |
| Sentry auth token                                       | Uploading source maps and debug symbols    | GitHub Actions secret                                                   |

## Gaps found while writing this

- **`.env.example` is ahead of the code.** The six `S3_*` variables and `SENTRY_DSN` are listed there but the API does not read them yet. They are harmless placeholders until those features land; add each to `schema.ts` when it does.
- **`DATABASE_POOL_MAX` is read but not listed** in `.env.example`.
- **The mobile app has no API base URL setting.** Nothing in `apps/mobile/lib` reads one yet, so there is no way to point a build at a local or production API. It will be needed when sync lands.
- **`apps/mobile/config/prod.json` would not be git-ignored.** Only `config/dev.json` is. That is acceptable because the values are public, but decide deliberately whether to commit it.

## Rules

- Never commit `.env` or any real credential. `.gitignore` excludes `.env` and `.env.*` except `.env.example`.
- A new variable goes in three places in the same commit: `schema.ts`, `.env.example` and this file.
- For rotating a secret, see [Runbooks → Rotate secrets](runbooks.md#7-rotate-secrets).
