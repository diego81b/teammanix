# Medical certificates for staff-only people (issue 53)

Run date: 2026-12-07. Size S, simple fix. Pipeline areas that ran: impact assessment, implementation, code review, test verification and QA plan.

## What the issue asked

A person enrolled only as staff could not have a medical certificate: `POST /people/:id/certificates` answered 409 `CERTIFICATE_NOT_EXPECTED`, and `GET /people/:id` returned `certificate: null` for them, so the Certificato medico panel on their page was unusable. The issue asked to allow certificates for any person while keeping staff out of everything that judges eligibility: call-ups, the expiry digest, alerts and the season roster.

## What was decided and why

- No new endpoint and no new error code. The restriction is removed, and `CERTIFICATE_NOT_EXPECTED` leaves the API and the it, en and fr locales, since nothing replaces it.
- `RegistryService.detail` returns the certificate summary for every person. Staff without a certificate now show status `missing` in that field.
- The season roster stays players-only. The question of showing a staff badge there was answered at the start gate: no staff badge. The call-up, digest, alert and roster code already filter on `type: PLAYER` and was left functionally unchanged.
- A person who is both player and staff keeps one person-level certificate, and it counts for the player enrollment. Rule 11 in `ANALISI.md` now says so, because an admin could otherwise record a lighter certificate believing it applies to staff only.
- Edit and file upload had no staff check, so nothing was removed there.

## What was built

Backend (`apps/api`)
- `src/certificates/certificates.service.ts`: removed the staff-only check, the 409 branch and the two imports it left unused.
- `src/people/registry.service.ts`: the person detail always returns the certificate summary.
- `src/certificates/certificates-due.service.ts`, `src/certificates/certificate-alerts.service.ts`, `src/people/roster.service.ts`: rule 11 comments only.
- Integration specs in `test/certificates.int-spec.ts`, `certificates-due.int-spec.ts`, `certificate-alerts.int-spec.ts`, `callups.int-spec.ts`: the old 409 test now expects 201, plus new cases for staff-only create, edit, delete and read, a player-and-staff person, and an expired staff certificate that changes nothing in call-ups, the due list, alerts or the digest.

Web (`apps/web`)
- `i18n/locales/it.ts`, `en.ts`, `fr.ts`: dropped the `CERTIFICATE_NOT_EXPECTED` text. No page or component changed: the person page already shows the certificate panel for every non-disabled person.

Documentation
- `ANALISI.md` rule 11 and the certificates paragraph of `CLAUDE.md` rewritten for the new behavior.
- QA plan: `docs/qa-plans/issue-53_allow-medical-certificates-for-staff-only-people.md`.

## How it was verified

Tests were written first: 4 new tests failed (create returned 409) before the code change and passed after. The final state passes 120 integration tests in 6 suites (certificates, due list, alerts, call-ups, team roster, file certificates), 45 certificate unit tests, 40 web `i18n` tests, and the API typecheck is clean. Coverage on `certificates.service.ts` is 97 percent lines and 95 percent branches. The test verifier re-ran the integration suites, found 0 issues and 0 acceptance criteria gaps, and checked by reasoning that restoring the 409 or dropping a `type: PLAYER` filter would fail a test. The full suite was not run, and the web typecheck, browser check and e2e were not run.

- Code review: ready on the first pass, 0 issues above low. Two low issues accepted: a roster comment that overstates ("never shown here" while a staff row of someone who is also a player carries that person's summary) and one JSDoc line over the file's wrapping width.
- Test verification: ready.
- QA plan: 3 manual cases, 1 regression retest and 1 existing case to re-run.
- Security review and release plan did not run.

The four acceptance criteria are covered by integration tests: staff-only create (AC-1), edit, delete and read (AC-2), no effect on call-ups, digest and alerts (AC-3), and the player-and-staff person (AC-4).

## Still open

- The certificate panel on a staff-only person's page has not been seen in a browser. No web test renders it. Manual cases MT1 (add, edit expiry, delete, with a phone-width repeat), MT2 (player-and-staff person: badge on the person page and on the roster row) and MT3 (expired staff certificate shows on the person page and not in the season roster) cover it. Retest RT1 (add and delete a certificate on a player-only person) and existing case QA-7 (an overlapping season clone is refused) also need a person. The project rules say not to close the card until the browser check is done.
- No requirements document exists for this issue, so the QA outcome criterion is not established. The four criteria are the issue's own list.

## Risks accepted for shipping

- A person who is player and staff is judged on one person-level certificate. A certificate recorded "for staff" on such a person also counts for their player enrollment in call-ups and alerts. Rule 11 states it and a regression test covers it.
- Staff now show certificate status `missing` in `GET /people/:id`. No web code reads that field today, so nothing visible changes, but a future consumer could treat it as an alert.
- The player-only create path is asserted by API tests only, not by the person page. Retest RT1 covers it.

## Areas that did not run

Security review, release planning and feature documentation (the docs were updated directly in the implementation pass) did not run. Requirements and architecture phases were not part of this simple fix.
