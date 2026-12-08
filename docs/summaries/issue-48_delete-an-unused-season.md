# Delete an unused season (issue 48)

Run date: 2026-12-08. Size M, API, database and web. Pipeline areas that ran: impact assessment, requirements, architecture, implementation (two waves), code review, security review, test verification (with a real browser pass), QA plan and feature documentation.

## What the issue asked

A season created by mistake could not be removed, so a wrong draft stayed in the list for good. The issue asked for an admin-only `DELETE /seasons/:id` that removes a season with nothing attached, refuses one that is in use or closed, audits the deletion without personal data, and a "Delete season" action with a confirmation on the season page.

## What was decided and why

- A draft or active season is deletable when it has no enrollment, event or event series. The issue's first criterion says draft, but its test list also deletes an empty active season, so both are in. Closed seasons are never deletable, to keep their historical roster.
- The button shows on every draft and active season, and a season in use is refused only after the API answers 409 `SEASON_IN_USE`. The alternative, exposing a linked count so the button could be disabled upfront, would have widened the contract beyond the single endpoint the issue specifies.
- The audit criterion is proven by the API integration test (a `deleted_season` row with entity `Season` and no `meta`). Building a page or endpoint that reads the audit log would have moved the issue to size L and is a separate feature.
- The audit row is written right after the delete transaction commits, through the audit service, as every other deletion in the project does, and not inside the transaction. The audit service swallows its own errors by design, so a failed audit write is logged and does not undo the delete.
- The three tables that reference a season cascade on delete, so a row inserted between the count and the delete would have been wiped silently. The service therefore locks the season row (pessimistic write) inside the transaction before counting. The foreign keys were left as they were, with no schema change.
- The refusal reason shows in an alert inside the delete dialog, which stays open; a success goes to `/structure`.
- The check order is: not found (404 `SEASON_NOT_FOUND`, including another club's season), closed (409 `SEASON_CLOSED`), in use (409 `SEASON_IN_USE`).

## What was built

API and database:
- `apps/api/src/structure/season.rules.ts` (`canDeleteSeason`), `structure.service.ts` (`deleteSeason`: lock, three counts, delete, audit after commit), `structure.controller.ts` (`DELETE seasons/:id`, 204, admin through the class-level guard).
- `apps/api/src/entities/enums.ts`, a new migration and the snapshot: the `deleted_season` audit action.

Web:
- `apps/web/app/composables/useStructure.ts` (`removeSeason`) and `apps/web/app/pages/seasons/[id]/index.vue` (button, confirmation dialog naming the season and saying it cannot be undone).
- `apps/web/i18n/locales/it.ts`, `en.ts`, `fr.ts`: `errors.codes.SEASON_IN_USE` and the dialog texts.

Tests: `season.rules.spec.ts`, `apps/api/test/structure.int-spec.ts` (nine delete cases, including the concurrent-insert lock case), `apps/web/tests/nuxt/season-name.test.ts` (three cases), `apps/web/e2e/structure.spec.ts` (one case).

Documentation: one sentence added to the Structure bullet of `README.md`, and the season-cycle paragraph of `CLAUDE.md` rewritten to describe the delete rule. No changelog or API reference page exists in the project.

## How it was verified

The tests were written first, red then green. The test verifier re-ran the related suites: 174 tests passed, 0 failed. That included 54 structure integration tests under Testcontainers, 12 season page tests, 30 season rule unit tests and the i18n and access unit tests. Coverage of the changed service file was 91.5% lines. `npx nuxt typecheck` was clean and the new e2e case passed. The full suite was not run, as the project rules ask for a targeted run.

- Code review: ready, no critical or high issue. Two findings were accepted: the real-browser check had not run at that point, and the `CLAUDE.md` rewrite nests one long sentence too deeply.
- Security review: secure, 0 findings. Attacks tried and closed: deleting another club's season, a non-admin caller, destroying data through the cascade, deleting a closed season, probing the 409 for counts, and personal data in the audit row.
- Test verification: ready, 0 acceptance criteria gaps. A real-browser pass at 390x844 with a real admin and manager showed: an empty draft deleted and gone from `/structure`; a season with an enrollment refused with the dialog open and the translated alert; a closed season with no delete button; a manager redirected to `/`; a console with no error other than the browser's own line for the expected 409.
- QA plan: ready, two manual cases for the dialog and refusal wording in English and French at desktop width, plus two existing cases to re-run.

All nine acceptance criteria are covered by automated tests. Four also have the browser pass behind them.

## Still open

- The delete dialog and the refusal wording were seen only in Italian at phone width. English and French rest on the i18n unit test, which proves the keys exist but not how the text reads or lays out. The two manual QA cases cover this.
- After the refusal in the browser, the season surviving was proved by the integration case and not re-read in the structure list.
- The test verifier did not re-run the e2e case and reused the implementer's run; the same flow was driven by hand in the browser.

## Risks accepted for shipping

- A low-impact cosmetic defect: on first open the delete dialog shows an empty bordered band between the text and the buttons, because the alert slot is always rendered. It can be fixed by rendering that slot only after a refusal.
- If the audit write fails after the commit, the season is gone and the failure is only logged. This needs an infrastructure failure and gives no path to an attacker.
- The migration `down()` fails once `deleted_season` rows exist.
- The button is offered on seasons in use and refused after the click, so an admin may need a first refusal to learn the rule. The dialog text states the reason.

## Areas that did not run

Release planning did not run. The project has no changelog, so the documentation step was limited to the README line.
