# Show the admin the club's certificates to chase on the home (issue 70)

Run date: 2026-12-30. Size L, medium effort, one run. Areas that ran: impact assessment, architecture, implementation (two waves and one fix pass), code review, security review, test verification (with a recheck), QA plan and documentation. The work is slice S4 of the home dashboard design of issue 56, checked against develop after issue 69.

## What the issue asked

An admin of a club should see on the home, above the next events, how many players have a medical certificate that is expired, missing or expiring within 30 days, and who they are. Each person opens their own page. The home of staff and players does not change.

## What was decided and why

- One new read, `GET /api/certificates/club-summary`, returns exact counts for the whole club and at most five people. The counts are not cut by the cap, so the totals stay true when the list is short. Counts alone were rejected: the block needs a page that names the people, and each season opened would write its own audit row.
- Players with no certificate count as missing (issue 56, D2). The per-season list still leaves them out, as before.
- The route is admin only. The handler carries `@AdminOnly()`, because the controller it sits in is open to any member of the club. The home's `v-if` is not the control.
- Each successful call writes one `certificate_read` audit row on the club, with no content in `meta`, even when nothing is due. A refused call writes none.
- Order: expired by expiry date, then missing, then expiring by date. Ties and the missing group go by surname, name and person id.
- The block loads and retries on its own, so a failed read leaves the next events in place.

## What was built

API: `certificate-summary.rules.ts` (new), the pure rule that groups enrollments by person, drops valid certificates, counts, sorts and caps; `certificates-due.service.ts`, with a new `club()` method and `ofSeason` unchanged; `certificates-due.controller.ts`, with the new admin route.

Web: `CertificatesBlock.vue` (new), mounted in `pages/index.vue` for the admin view only; `types/api.ts` and `useCertificates.ts`; the block texts under `home.certificates` in `it.ts`, `en.ts` and `fr.ts`.

Tests and docs: eight new test cases (four rule, three integration, one home), with assertions added to existing home and integration tests; one Added entry under Unreleased in `CHANGELOG.md`; one glossary row in `docs/glossary.md`. The project keeps no API reference file, so the contract is pinned in the integration test instead.

No table, column or index changed, and no existing route or rule changed.

## How it was verified

- Automated: the targeted run passed 229 tests and failed none: 159 web tests related to the change, 49 API unit tests, 13 API integration tests and 8 e2e tests on the home. Both typechecks are clean. Coverage of the changed web files is 97.6 percent of lines, 95 percent of branches and 95.5 percent of functions. Coverage of the three changed API files, measured afterwards with their two specs, is 100 percent of lines and 95 percent of branches.
- Every criterion has automated tests. AC-14 (counts and people) has rule, integration and home tests. AC-15 (one audit row per call, none on refusal) has an integration test. AC-16 (the per-season list is unchanged) rests on the existing tests.
- Code review found no issue. Security review found no finding: it checked role bypass, cross-club reads, over-exposure of health data and the audit row.
- Test verification found three medium gaps: no home test checked the date text of a row, no integration case covered a player in a draft season, and the order test did not prove date order. A fix pass closed all three, and a recheck passed.
- Browser: the admin at 1440 and 390 px saw exact counts, five rows in urgency order, a person in two teams shown once and a long name wrapping. A row opens the person's page. Staff see no block and make no call to the read. Console clean, no horizontal overflow. The error state was checked with the first two reads failed, because the page repeats a failed read once by itself; Retry restored the counts.
- The browser checks ran through a scripted Playwright session on the installed Chrome, not through the Chrome DevTools MCP that the project rules name.

## Still open

- Constraint C11 is open. No person has yet read the English and French block texts (QA check 1), and no person has judged the layout at 390 px with a long name and two teams (QA check 2). Both need the test club in the development database.
- The browser run left a QA club with two teams and seven players, and a QA staff account enrolled as coach, in the development database.
- No outcome metric. The issue names none.

## Risks accepted for shipping

- Names of up to five people with an expired, missing or expiring certificate appear on every opening of the admin home, without a request. The cap, the admin-only check and the contract fields (no file, document or certificate id) limit the exposure.
- Missing and expiring people beyond the five-row cap appear only in the counts. No page lists the players with no certificate for the whole club.
- No automated test proves that staff and players never call the read from the home. The code and the browser run show it.

## Areas that did not run

Requirements analysis did not run again: the criteria of issue 56 still matched. Release planning did not run: the change has no migration, infrastructure or CI file.
