# Fix the back link of the team absences page (issue 46)

Run date: 2026-12-07. Size XS, simple fix. Pipeline areas that ran: impact assessment, implementation, code review, test verification and QA plan.

## What the issue asked

The back link on the team absences page (`apps/web/app/pages/team-absences/[seasonId].vue`) was hard-coded to `/calendar/:seasonId` with the label "Calendario". The issue asked to point it at the season page instead, or to use browser history, and to add a Nuxt test.

## What was decided and why

- The issue's fix as written would have broken staff. Two pages link to the absences page: the season page (admins only) and the team calendar, which shows the button to anyone who can read the roster, non-admin staff included. `/seasons` is admin-only, so a fixed `/seasons/:seasonId` link would send staff to `/`.
- The link is role-based, the same pattern the calendar page already uses for its own back link. Admins go to `/seasons/:seasonId` with the existing `events.backToSeason` label. Everyone else keeps `/calendar/:seasonId` with the `teamAbsences.toCalendar` label. No new i18n key.
- Browser history was rejected: a direct link or a page reload has no history entry to go back to.
- Question answered at the start gate: an admin who opens the page from the calendar, not the season page, still gets the season link. Tracking the origin with a `?from=` query would have touched three files and added a mechanism, so it was not done.

## What was built

Web (`apps/web`)
- `app/pages/team-absences/[seasonId].vue`: the back link is a computed value that depends on `session.isAdmin`, with the label switching accordingly.
- `tests/nuxt/team-absences-page.test.ts` (new): mounts the page and asserts the exact link target and label for an admin and for a non-admin coach, and that the coach has no season link. No other page had a test mounting this one.

No API, schema, i18n or documentation file changed.

## How it was verified

The test was written first. With the production change reverted, the admin test fails and the staff test passes (it guards the staff case); with the fix both pass. The related Nuxt tests plus the calendar and personal absences neighbours pass: 13 tests in 3 files. The web typecheck is clean. The full suite and the i18n unit test were not run, since no i18n text changed.

The test verifier also checked the change in the real browser, with the web and API dev servers running and an admin and a linked non-admin staff user. As admin at 390px, the page shows "Torna alla stagione" pointing at `/seasons/:id`, and the link opens the season page. As staff, opening the page from the calendar shows "Calendario" pointing at `/calendar/:id`, and the link returns to the calendar. The console had no errors or warnings for either role.

- Code review: ready on the first pass, 0 issues.
- Test verification: ready, 0 issues, both acceptance criteria covered. No coverage percentage was measured.
- QA plan: nothing to verify by hand. No manual case, no retest, no existing case to re-run.
- Security review and release plan did not run.

## Still open

Nothing blocks the change. No requirements document exists for this issue, so the QA outcome criterion is not established. The two acceptance criteria are the ones given with the issue: the admin link opens the season page, and the calendar page behaves as before.

One cleanup remains in the development database. The browser check created two test users and one test club, and none were removed. They go away with the next `dev:reset-data` run, which needs the owner's confirmation first.

## Risks accepted for shipping

- An admin who arrives from the calendar goes back to the season page, not the calendar. This is the accepted behavior from the start gate.
- The working tree also held unrelated changes from issue 53 (locale files and certificate code). They were not part of this change and were not reviewed here.

## Areas that did not run

Security review, release planning and feature documentation did not run. Requirements and architecture phases were not part of this simple fix.
