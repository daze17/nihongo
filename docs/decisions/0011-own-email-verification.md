# 0011. Our own email verification, sent through a queue

- **Status:** Accepted
- **Decided:** 2026-12-30
- **Source:** Planning session on 2026-12-30; `README.md`, "Email verification"

## Context

Auth0 holds the credentials (decision 0006), and an email and password sign-up there starts with an unverified address. Before sync and classes exist, the API needs to know that a user owns their email. The app is mobile-only, so a link in an email has nowhere to land without a web page or app links.

## Decision

The API verifies the email itself with a 6-digit code typed into the app. `users.email_verified` in our database is the only record that counts: it is set by the code check, never copied from a later token, and Auth0's own verification email is switched off. Sending goes through a BullMQ queue on Redis, with a worker inside the API process; Amazon SES delivers in production and Mailpit catches mail locally. The code itself is kept in the same Redis, hashed, under a key that expires after 10 minutes. An unverified user is kept on the code screen.

## Alternatives considered

- **Auth0's verification email, with SES as Auth0's mail provider:** no code of ours, but it verifies by link, which a mobile-only app cannot bring back into the app, and the wording and timing stay in Auth0's dashboard.
- **A link instead of a code:** needs a web page or universal/app links.
- **Also writing the flag back to Auth0 through the Management API:** keeps the two flags in step, at the price of a machine-to-machine app and two more secrets. Nothing reads Auth0's flag, so it was left out.
- **A Postgres table for the codes:** survives a Redis restart, but needs a migration, an expiry check and a clean-up for something that lives 10 minutes. Redis is already required for the queue and expires keys by itself.
- **A signed code with nothing stored:** cannot count wrong guesses or be used only once.
- **Sending inside the request:** simpler, but sign-up would wait on the mail server and fail when it does.

## Consequences

- Redis is required in production now, not "when cron is no longer enough".
- Losing Redis data loses pending codes and queued emails. The user asks for a new code; nothing permanent is lost.
- Auth0's `email_verified` claim is ignored for `auth0|…` users and trusted for Google, Apple and Facebook, who have checked the address themselves.
- A user whose code email never arrives is stuck on the code screen; the final failed attempt is logged, and Sentry should report it once it is set up.
- Two API machines both run the worker. BullMQ hands each job to one of them.
- SES starts in a sandbox; production access and a verified domain are needed before the pilot.
