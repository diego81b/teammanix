# Hide calendar and team absences on a draft season (issue 45)

Run date: 2026-12-08. Size S, web only. Pipeline areas that ran: impact assessment, implementation, code review, test verification (with a real browser pass) and QA plan.

## What the issue asked

The season page offered the Calendar and Team absences shortcuts on a draft season, where there is nothing to show yet. The issue asked to hide both on a draft, keep them on active and closed seasons, and show them right after a draft is activated, without a page reload.

## What was decided and why

- The rule is a pure function, `seasonShortcuts(status)` in `apps/web/app/utils/season.ts`: a draft gets no shortcut, active and closed seasons get both. The page stays a thin shell, as the project rules ask, and puts a `v-if` on the two buttons.
- No code was needed for the "no reload" criterion. Activating a season already reloads the structure tree, and the shortcuts are computed from it, so the status badge and the buttons change together.
- Only the visibility of the buttons changes. The calendar and team absences routes stay reachable by URL, and the shortcut inside the calendar page itself is untouched, because the issue does not ask for either.
- No endpoint, schema, auth or translation change.

## What was built

All changes are in `apps/web`.

- Logic: `app/utils/season.ts` (`seasonShortcuts`, next to `seasonStatusItem`).
- Page: `app/pages/seasons/[id]/index.vue` (the two header buttons render from the computed shortcuts).
- Tests: `tests/unit/season.test.ts` (three cases: draft, active, closed).

## How it was verified

The tests were written first. The first run failed on the missing function, then all 27 tests of the season unit file passed after the code, and `npx nuxt typecheck` was clean. The full suite and the e2e suite were not run, as the project rules ask for a targeted run.

- Code review: ready, 0 issues.
- Test verification: ready, 0 issues, 0 acceptance criteria gaps. The implementer and the reviewer could not open a browser, so test verification ran the browser check against the already running servers at 390x844: the draft page shows only Rename and Activate on one row with no overflow and 44 px buttons, activating on the open page showed both shortcuts without a reload, a closed season still shows both, and the console had no error from the change.
- QA plan: ready, no manual case needed, since the pure rule is unit-tested and the page wiring was already seen in the browser.

All four acceptance criteria are covered: three by automated tests, and the activation-without-reload case by the browser run only.

## Still open

- The `v-if` wiring on the page has no automated test, and neither does the activation-without-reload behaviour. Both rest on the single browser run of this issue, so a later edit to the page header could break them unnoticed by the test suite.
- Coverage was not measured.

## Risks accepted for shipping

- The shortcuts are hidden, not blocked: a draft season's calendar and team absences pages still open if someone types the URL.
- The one 409 in the browser console during the check came from a fixture mistake of the tester (activating a draft while another season of the team was active), refused by the API as expected.

## Areas that did not run

Requirements, architecture, security review, release planning and feature documentation did not run. The change has no endpoint, schema or auth impact, and the project documentation was not updated in this run.
