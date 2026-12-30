# Decision records

One short file per significant technical choice, so the reasoning survives after the details are forgotten.

**How these were written.** Records 0001 to 0010 were written on 2026-11-14 from `PLAN.md`, the README and the commit history, after the decisions had been made. The Context, Decision and Alternatives sections repeat what those sources say. Where a source gives no alternatives, the record says "Not recorded" rather than guessing. The Consequences sections were derived from the code and the plan at the time of writing; correct them where your experience differs.

| #    | Decision                                                                                       | Status                            |
| ---- | ---------------------------------------------------------------------------------------------- | --------------------------------- |
| 0001 | [Flutter for the mobile app](0001-flutter-mobile.md)                                           | Accepted                          |
| 0002 | [Offline-first: lessons and scheduling run on the device](0002-offline-first.md)               | Accepted                          |
| 0003 | [Own TypeScript backend: NestJS, Drizzle and Postgres](0003-typescript-backend.md)             | Accepted                          |
| 0004 | [One oRPC contract on shared zod schemas](0004-orpc-contract-and-shared-schemas.md)            | Accepted                          |
| 0005 | [Controller, service, repository layering enforced by lint](0005-backend-layering.md)          | Accepted                          |
| 0006 | [Auth0 for sign-in; the API only verifies tokens](0006-auth0.md)                               | Accepted                          |
| 0007 | [Portable hosting: Docker on Fly.io, Neon Postgres, Cloudflare R2](0007-hosting.md)            | Accepted, not yet implemented     |
| 0008 | [Forward-only, reviewed SQL migrations](0008-forward-only-migrations.md)                       | Accepted                          |
| 0009 | [One Turborepo and pnpm monorepo, including the Flutter app](0009-monorepo.md)                 | Accepted                          |
| 0010 | [Separate APIs for the mobile app and the admin web app](0010-separate-user-and-admin-apis.md) | Accepted, admin API not yet built |
| 0011 | [Our own email verification, sent through a queue](0011-own-email-verification.md)             | Accepted                          |
| 0012 | [The MVP is authentication and learning Japanese](0012-mvp-scope.md)                           | Accepted                          |

## Adding a record

1. Copy [template.md](template.md) to `NNNN-short-title.md` with the next number.
2. Write it when the decision is made, in the same pull request as the change.
3. Keep it to one page. Record what was rejected and why; that is the part that gets forgotten.
4. Never rewrite an accepted record. If the decision changes, add a new record and set the old one's status to "Superseded by NNNN".

Write a record when a choice is expensive to reverse, when you picked between real alternatives, or when you expect to ask "why did I do it this way?" later. Routine library upgrades and bug fixes do not need one.
