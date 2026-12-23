# Guide a new club and hide Calendar until it has a team (issue 67)

Run date: 2026-12-23. Size L, web only. Pipeline areas that ran: impact assessment, implementation plan, implementation (two waves and one fix pass), code review, security review and test verification (with a real browser pass and a recheck). The work is the first slice of the home dashboard design of issue 56.

## What the issue asked

A new club with no teams gave its admin an empty home and a Calendar entry with nothing in it. The issue asked for three things:

- An admin of a club with no teams sees the first steps on the home, and no Calendar entry in the menu.
- Creating the first team brings Calendar back without a reload.
- A staff member or player who belongs to no team sees a message instead of an empty card.

## What was decided and why

- The no-team message says "no team with a season in progress", in Italian, English and French. "You are not in a team" would be false for someone already enrolled in a season that is still a draft. Telling those cases apart needs an API change, which the issue excludes.
- A member counts as having a team only with a season in progress. A closed season does not count.
- Calendar is hidden only when the app knows the club has no teams. While the answer is unknown, or when reading the club structure fails, the entry stays and an admin sees the next-event view. Hiding it is presentation only: the API and the route guards still control access.
- The first steps are create a team, open a season and invite people. The season step is shown as not yet available, with no button, because the view exists only while there is no team.
- The "has teams" flag depends on the team list alone. A failed read of the sport profiles does not turn an empty club into a club with teams, or keep Calendar hidden after the first team.
- The rules that choose the home view are pure functions, tested first. The page and the menu stay thin, as the project rules ask.

## What was built

All code is in `apps/web`. No endpoint, schema or permission change.

- Home: `app/utils/dashboard.ts` (new, the view rules), `app/components/dashboard/FirstSteps.vue` (new), `app/pages/index.vue` (chooses the view).
- Menu and state: `app/utils/navigation.ts`, `app/stores/unit.ts` (the "has teams" flag and its loading state), `app/layouts/default.vue`, `app/pages/structure.vue` (hands the new team list to the store after a change).
- Texts: `i18n/locales/it.ts`, `en.ts`, `fr.ts`.
- Tests: `tests/unit/dashboard.test.ts`, `tests/nuxt/home.test.ts` and `e2e/first-steps.spec.ts` (new), plus `tests/unit/navigation.test.ts`, `tests/nuxt/unit-term.test.ts`, `e2e/navigation.spec.ts` and `e2e/layout.spec.ts`.
- `CHANGELOG.md`: one entry.

## How it was verified

The unit and Nuxt tests failed before the code. The new end-to-end spec and the new layout check were written after it. In the related Vitest files 175 tests passed. The covered end-to-end specs passed except one known failure (see below), and `npx nuxt typecheck` was clean. After the last fixes, the first-steps and navigation specs passed again (5 tests). The full suite was not run.

- Code review: ready, no critical or high issue.
- Security review: secure, no findings.
- Test verification: ready. All three acceptance criteria are covered by automated tests and were confirmed in the browser.
- Browser check at 1440px and 390px: an admin of an empty club, a staff member without a team and a player without a team, in Italian, English and French. Creating the first team brought Calendar back at once (checked in Italian). No horizontal overflow and no console error from the change.
- Failed reads: with the structure or sport profiles request blocked, the home and menu behaved as described above (checked in Italian).

## Still open

The ledger has no open question and all four constraints are resolved. Outside it:

- `apps/web/e2e/structure.spec.ts`, the test at line 158, fails: it expects the button "Iscrivi in più squadre" after the person is already enrolled in every team, where the page no longer shows it (commit `658f98a`). Should its last assertions change to expect no button? The failure predates this issue.
- The menu description in `apps/web/CLAUDE.md` does not mention that Calendar is hidden while the club has no teams. Should it?

## Risks accepted for shipping

- A new admin does not see the first steps right after creating the club, because that flow ends on the settings page. They appear when the admin opens the home.
- Staff and players of a club with no teams still see Calendar in their menu, as the design accepts.
- A player removed from a team while its season is in progress still sees the next-event card, not the no-team message.
- If an admin switches club while the Teams page is still loading, the menu and home can follow the previous club until the next refresh. No data of that club is shown. Found by review, not reproduced.
- If the sport profiles cannot be read, the menu of a club that uses groups can keep the word "team" until a later load succeeds.
- No test checks that the "has teams" flag is cleared when switching between two clubs where the user is admin.

## Areas that did not run

Requirements, architecture, release planning, feature documentation and a QA plan did not run for this issue. The design comes from issue 56.
