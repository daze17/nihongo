# Accounts and services

Every external service the project depends on: what it does, whether it is set up, and who owns the account. No passwords, tokens or keys go in this file; for those see [environment.md](environment.md).

**How this file was filled in.** The service, purpose and status columns come from the code and `PLAN.md`. The **Owner account**, **Plan** and **Cost** columns are marked _fill in_ because only the account holder knows them. The fees and tiers named in the notes are from general knowledge and were not checked against current pricing pages; confirm them when you sign up.

## Status key

- **In use**: the code depends on it today.
- **Configured**: set up and wired in, optional for local development.
- **Planned**: named in `PLAN.md`, no account or setup yet.

## Services

| Service             | Used for                                                              | Status     | Owner account | Plan      | Cost      | Console                    |
| ------------------- | --------------------------------------------------------------------- | ---------- | ------------- | --------- | --------- | -------------------------- |
| GitHub              | Source code, CI (`ci.yml`), later deploy workflows                    | In use     | _fill in_     | _fill in_ | _fill in_ | github.com                 |
| Auth0               | Sign-in (Google, Facebook, Apple, email), access tokens               | Configured | _fill in_     | _fill in_ | _fill in_ | manage.auth0.com           |
| Google Cloud        | OAuth client for Google sign-in through Auth0                         | Planned    | _fill in_     | _fill in_ | _fill in_ | console.cloud.google.com   |
| Meta for Developers | Facebook login app; public use needs Meta's app review                | Planned    | _fill in_     | _fill in_ | _fill in_ | developers.facebook.com    |
| Apple Developer     | iOS signing, TestFlight, App Store, Sign in with Apple                | Planned    | _fill in_     | _fill in_ | _fill in_ | developer.apple.com        |
| Google Play Console | Android distribution                                                  | Planned    | _fill in_     | _fill in_ | _fill in_ | play.google.com/console    |
| Fly.io              | Hosts the API: 2 machines, `shared-cpu-1x`                            | Planned    | _fill in_     | _fill in_ | _fill in_ | fly.io/dashboard           |
| Neon                | Production Postgres with point-in-time restore                        | Planned    | _fill in_     | _fill in_ | _fill in_ | console.neon.tech          |
| Cloudflare          | R2 bucket `nihongo-media` for audio; custom domain for media          | Planned    | _fill in_     | _fill in_ | _fill in_ | dash.cloudflare.com        |
| Redis host          | BullMQ job queues (email today); provider undecided                   | Planned    | _fill in_     | _fill in_ | _fill in_ |                            |
| Amazon SES          | Sends email in production: verification codes                         | Planned    | _fill in_     | _fill in_ | _fill in_ | console.aws.amazon.com/ses |
| Sentry              | Error and crash reporting for the API and the app                     | Planned    | _fill in_     | _fill in_ | _fill in_ | sentry.io                  |
| Better Stack        | Uptime monitor on `/health`                                           | Planned    | _fill in_     | _fill in_ | _fill in_ | betterstack.com            |
| Azure (Speech)      | Neural TTS for lesson audio (ja-JP Nanami, Keita)                     | Planned    | _fill in_     | _fill in_ | _fill in_ | portal.azure.com           |
| PostHog             | Product analytics; self-hosted or cloud, undecided                    | Planned    | _fill in_     | _fill in_ | _fill in_ | posthog.com                |
| Domain registrar    | `nihongo.app` is used in the Auth0 API identifier and claim namespace | Unknown    | _fill in_     | _fill in_ | _fill in_ |                            |

Local development needs none of the planned services: Postgres, Redis, MinIO and Mailpit (which catches outgoing email) run in Docker Compose, and the app works in guest mode without Auth0.

## Notes per service

**GitHub.** The `check` job runs on `macos-latest`. For a private repository, macOS runner minutes are billed at a higher rate than Linux minutes, so this job is the one to watch if the Actions quota runs low.

**Auth0.** Its built-in Google keys work for testing only. Production needs your own Google OAuth client, a Meta app and an Apple Services ID with a Sign in with Apple key, which is why Google Cloud, Meta and Apple appear as separate rows. The tenant region matters for latency; the README suggests Japan. Setup steps are in the README under "Auth0 setup".

**Amazon SES.** A new account starts in the sandbox, where it can only send to addresses you have verified yourself; request production access before the release. Verify the sending domain (DKIM records at the DNS host) so mail does not land in spam, and create an IAM user allowed only `ses:SendEmail` for the API. Billing is per email sent.

**Redis host.** The API needs it in production as soon as email verification ships: the email queue lives there. Pick a provider reachable from Fly.io.

**Apple Developer.** A paid yearly membership (about 99 USD), and approval can take a few days, so register before you need TestFlight. The bundle ID in use is `com.bilguun.nihongo`.

**Google Play Console.** A one-time registration fee (about 25 USD). New personal accounts may have to run a closed test with a minimum number of testers before they can publish to production; check the current rule early because it affects the release timeline.

**Fly.io.** Usage-billed. Two always-on machines are the main cost.

**Neon.** `PLAN.md` calls for a `main` branch for production and a `dev` branch for staging. Confirm the history retention window on the chosen plan, because the [restore runbook](runbooks.md#6-restore-the-database) depends on it.

**Cloudflare R2.** Chosen for zero egress fees on audio. Billing is by storage and operations.

**Domain.** The code references `https://api.nihongo.app` and `https://nihongo.app/` only as identifiers, which work without owning the domain. Record here whether the domain is registered and where. You will need a real domain for the R2 public media URL, the privacy policy page both stores require, and a production API hostname.

## Data sources and licences

Not accounts, but external dependencies with terms you must follow when the app ships.

| Source    | Used for              | Check before release                        |
| --------- | --------------------- | ------------------------------------------- |
| JMdict    | Vocabulary            | Attribution wording required by its licence |
| KANJIDIC2 | Kanji data            | Attribution wording required by its licence |
| KanjiVG   | Stroke order graphics | Attribution and share-alike terms           |
| Tatoeba   | Example sentences     | Per-sentence attribution terms              |

Put the required attributions on an "About" or "Licences" screen in the app.

## Account hygiene

- Register every service with the same owner email, or record the exception in the table.
- Turn on two-factor authentication everywhere, and keep recovery codes in a password manager.
- When a second person joins, invite them as a member; never share a login.
- Set a billing alert on each usage-billed service (Fly.io, Neon, Cloudflare, Azure).
- When a service moves from Planned to In use, update this table and add its variables to [environment.md](environment.md).
