# Nihongo

Japanese learning app for Mongolians, explained in Mongolian. Flutter mobile app and TypeScript packages in a Turborepo monorepo.
See [PLAN.md](PLAN.md) for the full build plan.

## MVP scope

The MVP is **authentication** (sign up, log in, email verification) and **learning Japanese** (kana and the first N5 units, lessons, review, progress synced to the account). Mock tests, the "Ready for Japan" checklist and school classes come after the MVP; see [decision 0012](docs/decisions/0012-mvp-scope.md).

## Design

- [Mobile app design](https://claude.ai/artifact/7j47DVn7wfRuq9QV5pow9S): the MVP screens first, then the screens for later stages, with the colour and type foundations.
- Logo files are in `apps/mobile/assets/brand/` (SVG) and `apps/mobile/assets/brand/png/`.

The design link is private. Ask the owner for access.

## Requirements

- Flutter stable, Xcode + CocoaPods, Android Studio
- Node 22 (`nvm use` reads `.nvmrc`) and pnpm 10
- Docker Desktop

## Getting started

```sh
nvm use
pnpm install
cp .env.example .env        # already matches docker-compose defaults
pnpm services:up            # Docker: postgres :5432, redis :6380, minio :9000 (console :9001), mailpit :8025
pnpm db:migrate && pnpm db:seed
(cd apps/mobile && flutter pub get)
```

## Everyday commands

```sh
pnpm turbo run lint typecheck test   # everything, cached
pnpm --filter mobile dev             # flutter run
pnpm backend:dev                     # user API (apps/backend/user) on :3000, API reference at /docs
pnpm test:e2e                        # API e2e against the Docker Postgres (db nihongo_test) and Redis
pnpm db:generate                     # new migration after editing packages/db/src/schema
pnpm db:studio                       # browse the database
pnpm --filter @repo/schema test      # one package
pnpm format                          # prettier for TS/JSON/YAML
pnpm --filter mobile format          # dart format
pnpm services:down
```

## Layout

```
apps/mobile          Flutter app (scripts in package.json bridge to Turbo)
apps/backend/user    NestJS 12 API for the mobile app, implementing the oRPC contract
apps/backend/admin   (later) NestJS API for the admin and teacher web app
packages/schema      zod schemas, source of truth
packages/contract    oRPC contract: every endpoint's path, input and output
packages/db          Drizzle client, schema and migrations
packages/content     content pipeline (dictionary data -> lesson JSON)
packages/tsconfig    shared tsconfig presets
.oxlintrc.json       shared oxlint rules (the backend extends it with its own)
```

## Backend layers

```
controller  ──▶  service  ──▶  repository  ──▶  Postgres (Drizzle)
oRPC contract    business rules   queries only
```

- **Controller** implements the oRPC contract and calls a service. No logic.
- **Service** holds the business rules and throws `ORPCError`. It never touches the database.
- **Repository** (`*.repository.ts`) is the only place that imports Drizzle. It returns plain rows. Each method takes an optional transaction so services can combine calls with `TransactionManager.run()`.

Backend apps live in `apps/backend/`:

- `apps/backend/user` is the API the mobile app calls: content today, then auth, profile and sync.
- `apps/backend/admin` will be a separate API for the admin and teacher web app, with its own guards and deploy.

Both share `packages/contract`, `packages/db` and `packages/schema`.

Oxlint enforces this: importing `drizzle-orm` or the database injector outside a repository fails `pnpm lint`.

## Adding an endpoint

1. Declare it in `packages/contract` with `oc.route({ method, path })`, `.input()` and `.output()` zod schemas.
2. Add the query to a repository, the logic to a service, and implement the route in a controller with `@Implement(contract.x.y)`. Throw `ORPCError('NOT_FOUND', ...)` from the service for expected errors.
3. `pnpm --filter @repo/contract openapi` writes `packages/contract/dist/openapi.json` for the Dart client.

Every error, from oRPC or Nest, comes back as `application/problem+json`.

## API endpoints so far

| Route                        | Purpose                                                   |
| ---------------------------- | --------------------------------------------------------- |
| `GET /health/live`           | Liveness, no dependencies                                 |
| `GET /health`                | Readiness, pings Postgres                                 |
| `GET /v1/content/manifest`   | Content version and counts                                |
| `GET /v1/content/kana`       | Kana rows from Postgres                                   |
| `POST /v1/auth/register`     | Creates the account for the Auth0 user (sign-up)          |
| `POST /v1/auth/login`        | Signs in a registered user, 404 if not registered         |
| `POST /v1/auth/email/verify` | Checks the emailed 6-digit code, marks the email verified |
| `POST /v1/auth/email/resend` | Emails a new code, at most once a minute                  |
| `GET /v1/me`                 | Signed-in user, 404 if not registered                     |
| `GET /openapi.json`          | OpenAPI spec generated from the contract, dev only        |
| `GET /docs`                  | Scalar API reference, dev only                            |

## Auth0 setup

Sign-in (email and password) runs on Auth0. The API only checks Auth0 access
tokens (`apps/backend/user/src/auth`). Auth0 holds the credentials, but an Auth0 account alone
is not an account here: the app's **Sign up** calls `POST /v1/auth/register`, which creates the
`users` row, and **Log in** calls `POST /v1/auth/login`, which answers 404 for anyone who
never registered.
Without Auth0 settings the app stays in guest mode and `/v1/me` answers 503.

1. Create an Auth0 tenant. The Japan region is closest to Mongolia.
2. **APIs → Create API**: identifier `https://api.nihongo.app`, signing RS256. Turn on
   **Allow Offline Access** so the app gets refresh tokens.
3. **Applications → Create Application → Native**, then set both lists below. Replace
   `DOMAIN` with your tenant domain. Turn on refresh token rotation.
   - Allowed Callback URLs and Allowed Logout URLs:
     ```
     com.bilguun.nihongo://DOMAIN/ios/com.bilguun.nihongo/callback,
     com.bilguun.nihongo://DOMAIN/android/com.bilguun.nihongo/callback
     ```
4. **Authentication → Database**: keep the default `Username-Password-Authentication`
   connection and enable it for the native app (**Applications → your app → Connections**).
   The app opens Auth0's login page for that connection only, so no social buttons appear.
   On the API, open **Application Access** and authorize the native app for user access;
   new tenants refuse the login otherwise.
5. **Actions → Library → Create Action (Post Login)**, deploy it, and add it to the Login flow.
   Access tokens only carry the user id by default; this adds the profile the API stores:

   ```js
   exports.onExecutePostLogin = async (event, api) => {
     const ns = "https://nihongo.app/";
     const u = event.user;
     if (u.email) {
       api.accessToken.setCustomClaim(ns + "email", u.email);
       api.accessToken.setCustomClaim(
         ns + "email_verified",
         Boolean(u.email_verified),
       );
     }
     if (u.name) api.accessToken.setCustomClaim(ns + "name", u.name);
     if (u.picture) api.accessToken.setCustomClaim(ns + "picture", u.picture);
   };
   ```

6. **Branding → Email Templates → Verification Email**: turn the template off. The API sends
   its own verification code (see "Email verification" below); with the template on, every
   new user gets two emails.
7. Backend: set `AUTH0_DOMAIN` and `AUTH0_AUDIENCE` in `.env`.
8. Mobile: copy `apps/mobile/config/dev.example.json` to `apps/mobile/config/dev.json` and fill
   it in. `pnpm dev` passes it to `flutter run`. Android reads the same file for its callback.

## Email verification

A new email and password user has to prove they own the address before they can use their
account. Auth0's `email_verified` flag is not used for them; `users.email_verified` in our
database is set only by this check.

1. `POST /v1/auth/register` creates the user and puts a "send verification code" job on the
   `email` queue in Redis (BullMQ).
2. A worker inside the API process takes the job and sends the email: over SMTP to Mailpit in
   development, through Amazon SES in production.
3. The app shows the code screen and calls `POST /v1/auth/email/verify` with the 6-digit code.
4. `POST /v1/auth/email/resend` sends a new code, which cancels the old one.

A code works for 10 minutes and for 5 guesses, and a new one can be asked for once a minute.
The code is kept in Redis, as a hash only, under a key that Redis deletes after the 10 minutes;
there is no table for it. If Redis loses its data, pending codes are gone and the user asks for
a new one.
A failed send is retried twice, 10 and 20 seconds later. Emails are written in Mongolian, or in
English when the app is set to English.

Locally, every email lands in Mailpit: open <http://localhost:8025> to read the code.
Google, Apple and Facebook sign-ins arrive already verified and get no email.

## User API in Docker

```sh
docker build -f apps/backend/user/Dockerfile -t nihongo-backend-user .
docker run --rm --network nihongo_default -p 3100:8080 \
  -e DATABASE_URL=postgres://nihongo:nihongo@postgres:5432/nihongo nihongo-backend-user
```

TypeScript is 7.x. The NestJS CLI does not support it yet, so the backend is compiled with swc directly (`pnpm compile`) and type-checked with `tsc`; packages are bundled with tsdown.

# nihongo
