# Use a single column in the new person form (issue 50)

Run date: 2026-12-12. Size XS, web only. Pipeline areas that ran: impact assessment, implementation plan, implementation (one wave, three passes), code review (with two rechecks), test verification (with a real browser pass and two rechecks) and QA plan.

## What the issue asked

The new person form put its fields side by side on wide screens, and the contact hint ("provide at least one contact") sat inside the email field. When the hint wrapped, it pushed the email input down while the phone input stayed put. The issue asked for every field on its own row, the hint in its own block, and the "no email and no phone" error shown in the hint's place. No API change.

## What was decided and why

- The no-contact error replaces the hint in its own block under the email and phone fields. It does not show under the email input. This keeps every field still when the error appears, and the email field carries no second copy of the message.
- To do that, `validatePerson` reports the error on a dedicated field `contact`, and `PersonFields` renders a `contact` form field whose help text is the hint, replaced by the error.
- The form is shared, so the add-people-to-season modal gets the same layout in its "new record" branch. This was accepted as wanted: same form, same reading order.
- Review found that the error stayed on screen after the user typed an email or phone. The fix revalidates when email or phone changes, and a second review round narrowed it to revalidate only `contact`, silently, so a half-typed email does not show an invalid-email error.

## What was built

Web:
- `apps/web/app/components/PersonFields.vue` (single column, hint block bound to the `contact` error).
- `apps/web/app/utils/person.ts` (`validatePerson` reports the no-contact error on `contact`).
- `apps/web/app/components/NewPerson.vue` and `apps/web/app/components/EnrollPerson.vue` (the watcher on email and phone revalidates only `contact`).

Tests:
- `apps/web/tests/nuxt/new-person.test.ts` (new: single column with no grid, hint then error in it, en and fr, stale error cleared, first-character case).
- `apps/web/tests/nuxt/enroll-person.test.ts` (new-record branch, first-character case, dialogs unmounted between tests).
- `apps/web/tests/unit/person.test.ts` (error on the `contact` field).

No API, database, i18n key or composable change.

## How it was verified

The new tests failed first where a fix needed them (the two first-character tests were red before the last fix) and pass now: 13 in the nuxt project (new person and enroll person), 51 in the unit project (person and i18n). `npx nuxt typecheck` was clean. The full suite was not run.

- Code review: ready after each round. The first round raised one medium issue (stale error) and one low; the recheck raised one medium (the watcher showing an invalid-email error while typing); the last recheck found no issue.
- Test verification: ready. A medium gap (the hint text was only asserted in one locale) was closed by mounting the form in it, en and fr. Mutation runs of the two fixes confirmed the tests catch a regression.
- Browser check with real users, at 1440px and 390px, in it, en and fr, on the new person modal and the new-record branch of the enroll modal: the empty-contacts error replaces the hint with no layout shift, and the console had no error. The check ran with Playwright, not Chrome DevTools MCP.
- QA plan: delivered as a comment on GitHub issue #50, not as a file in the repository. It has one manual case: the hint wrapping to two lines at about 320px or at 200% text size, in the three languages. No earlier run saw the hint wrap.

## Still open

Nothing from the ledger. The one question (where the error shows) is answered, and all five constraints are resolved. The one remaining item is the manual wrap check above, which is not yet done by hand.

## Risks accepted for shipping

- Low: the shared form changes the enroll modal too. Accepted at the start gate.
- Medium, accepted in a quick fix: the first design left the error under the email input, which would have moved the phone field. The `contact` field design removed it.
- Low: the hint never wrapped to two lines in any browser run, so that case is covered only by the manual check.

## Areas that did not run

Requirements, architecture, security review, feature documentation and release planning did not run. The change has no API surface.
