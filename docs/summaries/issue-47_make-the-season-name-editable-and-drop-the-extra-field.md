# Editable season name and no "campionato" field (issue 47)

Run date: 2026-12-07. Size M, web only. Pipeline areas that ran: requirements, impact assessment, implementation (two passes), code review, test verification and QA plan.

## What the issue asked

An admin could not fix a season name after creating it, and the new-season form asked for a separate optional "campionato" field that the free-text name can already carry. The issue asked for the name to be suggested from the dates (for example "2026/27"), for the name to be editable, and for the extra field to go.

It said the season edit form already includes the name, but no season edit screen existed: the season page showed name, status, dates and league as read-only text, and nothing in the web app had ever called `PATCH /seasons/:id`. The run therefore added a new dialog instead of changing an existing one.

## What was decided and why

- The rename dialog changes the name only and sends only `{ name }`. A dates edit would bring `SEASON_OVERLAP` and date-error handling that no screen has ever used, and would contradict the project rule that no screen edits season dates.
- The name format is "2026/27", also for the clone proposal. Cloning a season named "2026/27" now proposes "2027/28" instead of the same name, because `proposeNewSeason` takes its name from `suggestSeasonName` of the new dates. The name example in it, en and fr and the unit tests follow the short format.
- A suggested name never overwrites a name typed by hand, and an invalid period leaves the name field empty. The rule lives in the pure helper `syncSuggestedName`, with each creation form keeping a local `suggested` string next to its state.
- The "campionato" field is hidden, not dropped. The column, the DTO and `SeasonDto.league` stay, there is no migration and no automatic merge into the name. Values already stored (up to 150 characters, against 60 for the name) no longer show anywhere, and admins can copy that text into the name by hand.
- The API needed no change: `PATCH /seasons/:id` already validates the name (1 to 60 characters, trimmed) and rejects closed seasons.
- The real-browser check moves to the QA step. Agents in this run have no browser tool, so the card closes only after a person runs the QA plan, with a developer watching the console.

## What was built

All changes are in `apps/web`.

- Logic: `app/utils/season.ts` (`suggestSeasonName`, `syncSuggestedName`, `proposeNewSeason` using the short name) and `app/composables/useStructure.ts` (`league` removed from `SeasonData`).
- Components and pages: new `app/components/SeasonRename.vue` (name-only dialog, 1 to 60 characters, validation on change), `app/components/StructureNewSeason.vue` and `app/pages/seasons/[id]/new.vue` (name suggested from the dates, no league field, state, summary row or payload entry), `app/pages/seasons/[id]/index.vue` (Rename button shown only when the season is not closed, league text removed).
- Texts: `i18n/locales/it.ts`, `en.ts`, `fr.ts` (short name example, new rename keys).
- Tests: `tests/unit/season.test.ts`, new `tests/nuxt/season-name.test.ts`, and `tests/nuxt/amministrazione.test.ts` (the rename call now uses `name`).
- QA plan: `docs/qa-plans/issue-47_make-the-season-name-editable-and-drop-the-extra-field.md`.

## How it was verified

Tests were written first. The first run failed on the missing helpers, the old "2026/2027" outputs and the missing dialog component, then passed after the code. A second implementation pass added a mount test of the clone wizard and a creation-dialog case opened with a previous season, after test verification found the wizard wiring untested.

The final targeted run covers six test files (season unit, structure unit, i18n, layout sources, season-name Nuxt, amministrazione Nuxt) with 215 tests passing and `npx nuxt typecheck` clean. The full suite and the e2e suite were not run, as the project rules ask. The test verifier replaced the `syncSuggestedName` call in the wizard with a plain value and the new wizard test failed, so the test catches a broken wiring. It also asserts that the clone and create request bodies carry no `league` key.

- Code review: ready after the second pass, 0 issues. One earlier unsure point (clone wizard watcher wiring untested) is closed by the new mount test.
- Test verification: ready, 0 critical or high issues, 0 acceptance criteria gaps, 1 low issue accepted (see Risks).
- QA plan: ready, 9 checks for a tester (5 manual cases, 1 exploratory charter at phone width, 3 existing cases to re-run).
- Security review, release plan and feature documentation did not run.

All 11 acceptance criteria are covered by automated tests. AC-1 to AC-5, AC-7, AC-8 and AC-10 are also set up as manual cases in the QA plan.

## Still open

- Q4: the real-browser run is still to do before the card closes. A person runs the QA plan at `docs/qa-plans/issue-47_make-the-season-name-editable-and-drop-the-extra-field.md`: MT1 (create a season, name fills as "2026/27", typed name kept, no league field), MT2 (rename on an active and a draft season, title and list update), MT3 (closed season has no Rename button and shows no stored league text), MT4 (clone proposes "2027/28", empty name on an invalid period), MT5 (length messages in it, en and fr), and the phone-width charter EC1. A developer watches the browser console with Chrome DevTools MCP during these cases and reports it on the card, because a tester has no developer tools. Mobile screenshots go on the card. Until then the new forms and the dialog have not been seen in a browser, and the project rules say not to close the card.
- No metric is tracked for season renames, so the outcome criterion is not established.

## Risks accepted for shipping

- Stored "campionato" text is hidden with no way to see it on screen. The API still returns it, and admins can copy it into the name.
- No test submits the rename dialog on the season page, so a dropped `@renamed="load"` on the page would leave the tests green and the title or list would not refresh. The browser case MT2 covers it. Accepted as low.
- A hand-typed name is kept when dates change, so a name typed early can end up out of step with the final dates. This is intended and covered by tests.

## Areas that did not run

Architecture, security review, release planning and feature documentation did not run. The change has no endpoint, schema or auth impact, and the project documentation was not updated in this run.
