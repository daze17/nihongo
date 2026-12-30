# 0012. The MVP is authentication and learning Japanese

- **Status:** Accepted
- **Decided:** 2026-12-30
- **Source:** Planning session on 2026-12-30; `PLAN.md`, "Product direction"

## Context

The first plan put four things in the MVP: the Japanese course, mock JFT-Basic and JLPT tests, the "Ready for Japan" requirement checklist and score, and school classes with teacher confirmation. At one point the plan page even ranked the readiness tracker ahead of the lessons. One person builds this in the evenings, and by this date the only part that works end to end is the account: sign-up, login and email verification. The lesson side still runs on sample data.

## Decision

The MVP has two parts. Authentication: sign up, log in, verify the email, delete the account. Learning Japanese: hiragana, katakana and the first N5 units explained in Mongolian, the lesson engine, spaced-repetition review, and progress synced to the account. Mock tests, Japan readiness and classes move to stage 2 of the roadmap in `PLAN.md` with their checklists intact.

## Alternatives considered

- **Keep the first MVP (course, tests, readiness, classes):** four products at once for one person; nothing would reach a learner for most of a year.
- **Readiness tracker first, lessons later:** cheaper to build, but it needs a school, teachers who confirm items and requirement data from GTN Mongolia before it is worth anything. None of that is in place.
- **Kana only:** the smallest option, but a learner finishes it in two weeks and has no reason to keep the account.
- **Local progress only, no sync:** would leave sign-in with no purpose in the MVP.

## Consequences

- The MVP can be released to anyone, without a school or a contract.
- The open work is the content pipeline, lesson engine and review (phases 3 to 5), then sync. Backend work beyond sync and deploy waits.
- The mobile app still has Tests, Pass and Class tabs built on sample data (`apps/mobile/lib/app/shell.dart`). They have to be hidden or removed before release.
- Nothing in the MVP earns money. Schools paying per student is a stage 2 question.
- Tables and columns for later stages (organisations, classes, test attempts) are not created yet, so stage 2 starts with migrations.
- Phase numbers in `PLAN.md` changed: the old Phase 6 is gone, and the old Phases 7 to 10 are now 6 to 9.
