# Show players and staff what waits for them on the home (issue 69)

Run date: 2026-12-30. Size L, medium effort, one run. Pipeline areas that ran: impact assessment, architecture, implementation (two waves and two fix passes), code review, security review, test verification (with a recheck), QA plan and documentation. The work is slice S3 of the home dashboard design of issue 56, checked against develop after issue 68.

## What the issue asked

A player or a staff member should see what waits for them on the home, above the next events: call-ups the player has not answered yet and, for staff who can send call-ups, call-ups of their teams that are not sent yet. Each row names its team and opens the call-up page. The admin home does not change.

## What was decided and why

- One read, `GET /api/callups/mine`, returns two lists, and the web merges them. The alternative was to add flags to the next-events read. That read is scoped by role and capped at five events, so a pending answer on the sixth event would be lost, and an admin scope would leak into the staff list.
- Call-ups to send are counted per event before the cap applies. The count is exact, and the cap of 20 falls on events, never on call-up rows.
- A player sees a call-up only after it is sent. Drafts never reach the player home.
- Staff see a call-up to send only for a team where they hold the permission to manage call-ups, decided by the same rule the Send route uses, never by role. An admin with no staff enrollment sees nothing in that list.
- Only scheduled events that have not ended, in an active season, are listed. A postponed event is not listed, although Send still works on it. An event with no call-up is not listed.
- The block shows on the staff and player home only.
- When nothing waits, the block keeps its title and one short line, as the next-events empty state does.

## What was built

Read (API):
- `apps/api/src/callups/mine.service.ts` and `mine.controller.ts` (new): the endpoint.
- `apps/api/src/callups/callup.rules.ts`: `groupUnsent`, the unsent call-ups per event.
- `apps/api/src/permissions/authorizations.service.ts`: `teamsWith`, the permission check over several teams.
- `apps/api/src/events/calendar.service.ts`: `toEntry` is exported for reuse.
- `apps/api/src/callups/callups.module.ts`: registration.

Home (web):
- `apps/web/app/components/dashboard/WaitingBlock.vue` (new).
- `apps/web/app/pages/index.vue`: the block shows for members only.
- `apps/web/app/utils/dashboard.ts`: `waitingItems`, the merge.
- `apps/web/app/composables/useCallups.ts` and `apps/web/app/types/api.ts`.
- `apps/web/i18n/locales/it.ts`, `en.ts`, `fr.ts`: the `home.waiting` texts.

Tests:
- `apps/api/test/callups-mine.int-spec.ts` (new, 9 cases), `apps/api/src/callups/callup.rules.spec.ts`.
- `apps/web/tests/unit/dashboard.test.ts`, `apps/web/tests/nuxt/home.test.ts`.

Docs:
- `CHANGELOG.md`: one bullet under Unreleased, Added.
- `docs/glossary.md`: two rows for the new terms.

No table, column or index changed, and no permission rule changed.

## How it was verified

- Automated: 424 related tests passed and none failed, 284 on the API and 140 on the web. The API suites were selected by name, not by import graph, and the full suite was not run. Coverage over the changed API files: lines 97.01 percent, branches 86.82, functions 98.33. Web lines 100.
- Acceptance criteria AC-3, AC-4 and AC-12 have automated tests. AC-13 (a player never sees a call-up that is not sent, staff see only their teams, no other person's details) has automated tests, and the one privacy case the first pass found missing is now covered.
- Code review: ready, no critical or high item. Two low items accepted.
- Security review: secure, with no finding in the first pass and in the recheck after the fix pass. It checked tenant scope, the team permission rule, and that the response carries no health data and no other person's name.
- Test verification: the first pass found one medium gap, a privacy case where a player removed from the team could keep seeing a pending call-up without a test failing. A test now covers it, and the recheck passed 9 of 9. Two low assertion gaps were accepted.
- Browser: a player and a coach of two teams, at 1280 and 390 px, with no console message, no horizontal overflow and screenshots read. It ran through a temporary Playwright script, not the Chrome DevTools MCP that the project rules name. The owner accepted that at the autopilot confirmation.
- QA plan: three manual checks for a person, covering the rows and their order, the coach's send round trip, and the phone layout. Not run yet.

## Still open

- Privacy sign-off for AC-13 before release. The repository owner signs it, and that OK has not been given. The UAT table does not yet name the sign-off owner.
- The three manual checks. They need a test club with a player who has one call-up to answer, a coach of two teams with call-ups still to send, and a team with a long name for the layout check.
- No outcome metric. The issue names none, so none is recorded.

## Risks accepted for shipping

- An admin who also coaches or plays does not see the waiting block, because the admin home keeps its own blocks. This follows the issue-56 design. Showing the block to such an admin is a small change if the product owner wants it.
- The home does not refresh by itself. After call-ups are sent on another screen, the event stays listed until Home is opened again. This is intended.
- Two medium test gaps were accepted without tests: the block's own read failure (its error and Try again inside the block) and a member with no team getting no block. The design covers both, but no automated test does yet.
- Low items accepted: the event row of the waiting block repeats the markup of the next-events row, so a change to one must be made in both; two assertion gaps, on the action text and on the order of answers.

## Areas that did not run

Release planning and deployment planning did not run for this issue.
