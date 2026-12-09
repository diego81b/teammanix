# Default the certificate expiry to one year after issue (issue 52)

Run date: 2026-12-09. Size S, web only. Pipeline areas that ran: impact assessment, implementation plan, implementation (one wave), code review, test verification (with a real browser pass) and QA plan.

## What the issue asked

Adding a medical certificate meant typing the expiry by hand, although it is almost always one year after the issue date. The issue asked the certificate form to propose the expiry as the issue date plus one year, to clamp 29 February to 28 February of the next year, and to never overwrite an expiry the admin typed. No API change.

## What was decided and why

- A new certificate form opens with the issue date set to today and the expiry already set to today plus one year. The issue's wording ("when the issue date is entered") would have left the expiry empty in the most common case, where the admin keeps today's date. The human chose to fill it on open at the start gate.
- `defaultExpiry` is a pure function in `utils/certificate.ts`. It returns the same day next year, 28 February for 29 February, and an empty string for an incomplete or invalid date. The clamp is written into the function because a native `setUTCFullYear(y + 1)` on 29 February gives 1 March.
- The form tracks whether the expiry was edited by hand with a plain flag set by the input handlers, and no watcher. A watcher on the issue date would have fired on the assignment made when the form opens and raced with the flag reset.
- Opening a saved certificate marks the expiry as edited, so changing its issue date never rewrites the saved expiry. Clearing the expiry by hand re-arms the proposal, so the next issue date change fills it again.

## What was built

Web:
- `apps/web/app/utils/certificate.ts` (`defaultExpiry`).
- `apps/web/app/components/PersonCertificates.vue` (the `expiryEdited` flag, handlers on the two date inputs, the proposal in `openForm`).

Tests: `apps/web/tests/unit/certificate.test.ts` (new `defaultExpiry` cases) and `apps/web/tests/nuxt/certificate-form.test.ts` (new file, five cases: open with proposal, issue date moves the expiry, hand-typed expiry kept, saved expiry kept on edit, clearing re-proposes).

No API, database, i18n or composable change. The payload sent on save is unchanged.

## How it was verified

The tests were written first: 10 unit cases and 4 of the 5 form cases failed before the code existed. The test verifier re-ran the related suites: 57 tests passed, 0 failed (30 in the certificate unit file, 27 across the new form test and `amministrazione.test.ts`), and `npx nuxt typecheck` was clean. The full suite was not run, as the project rules ask for a targeted run. The verifier also broke the code on purpose: with the component reverted, 3 of the 5 form tests failed; with the edited guard removed, the other 2 failed. Every form test fails under at least one realistic regression.

- Code review: ready, no critical or high issue, one low pre-existing finding (see risks below).
- Test verification: ready, 0 issues, the three acceptance criteria and the start-gate decision are covered by automated tests.
- Browser check, done by hand with a real admin: a new form opens with today and today plus one year. An issue date of 15/03/2026 gives an expiry of 15/03/2027. An issue date of 29/02/2028 gives 28/02/2029. An expiry typed by hand is kept when the issue date changes. A saved certificate keeps its expiry when its issue date changes. The console had no error other than one 400, caused by the test's own future issue date.
- QA plan: ready, three manual cases for the native date inputs (new form at desktop and phone width, hand-typed expiry kept through save, saved certificate kept on edit) plus the existing case QA-8 to re-run. The file is `docs/qa-plans/issue-52_default-the-certificate-expiry-to-one-year-after-issue.md`.

## Still open

Nothing from the ledger: the one question (open with the expiry filled or empty) is answered and recorded as decision D1. The component tests reach `openForm` through the component instance and drive the inputs with synthetic events, so the native date picker is covered only by the browser check above and the manual QA cases.

## Risks accepted for shipping

- Low, pre-existing: `todayIso` builds today's date from the UTC date. Between local midnight and 01:00 or 02:00 in Italy, a new form opens with yesterday as the issue date, and the new default expiry inherits that offset. The fix is to build the date from local parts, with a unit test around midnight, and it can wait for its own issue.

## Areas that did not run

Requirements, architecture, security review, feature documentation and release planning did not run. The change has no API surface, and the project has no changelog.
