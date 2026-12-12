# Show a missing certificate as an inline warning (issue 51)

Run date: 2026-12-12. Size S, web only. Pipeline areas that ran: impact assessment, implementation plan, implementation (one wave), code review, test verification (with a real browser pass) and QA plan.

## What the issue asked

On the person page, the medical certificate status sat in its own row under the "Certificato medico" title and read like another data field. A missing certificate showed as a neutral tag, so nothing signalled that action was needed. The issue asked for the status badge on the same line as the title, with `missing` shown as a warning. No API change.

## What was decided and why

- A missing certificate shows as an amber warning badge with the warning icon. The color and icon are overridden inside `CertificateBadge`, and the shared `variantCertificate` mapping stays as it is. This keeps the change to two production files. The cost is that the season roster page, which uses the same badge, now shows `missing` as a warning too. The human accepted that at the start gate. The team roster and team certificates pages keep the neutral tag.
- A valid certificate keeps the green badge, now in the title row. The alternative, no badge when valid, was rejected.
- Only the section summary badge moves. The individual certificate cards are unchanged.

## What was built

Web:
- `apps/web/app/components/CertificateBadge.vue` (warning color and icon for `missing`).
- `apps/web/app/components/PersonCertificates.vue` (the summary badge moves next to the `h2`, the separate row is gone).

Tests: `apps/web/tests/nuxt/person-certificates-status.test.ts` (new file, four cases covering the missing, valid and expired states and the badge position).

No API, database, i18n or composable change.

## How it was verified

The new spec failed first (4 of 4 red) and passed after the edits. The related suites passed: 9 tests in the nuxt project (the new spec and `certificate-form.test.ts`) and 30 in `certificate.test.ts`. `npx nuxt typecheck` was clean. The full suite and `i18n.test.ts` were not run, since no text was added.

- Code review: ready, no issue above low. Two low findings were accepted: two assertions in the new spec check for an icon string the markup may never contain, so they could pass whatever the component renders, and `missing` is tested twice inside the badge instead of once.
- Test verification: ready, the three acceptance criteria (missing, valid, expired on the title row) are covered. A first pass could not run a browser, so a recheck did it.
- Browser check with real users (an admin, a club, a team, an active season, four players), at desktop width and at 390px: missing shows the amber badge with the icon on the title row, valid shows green, expired shows red, with no separate status row. The season roster shows the amber `missing` on the affected rows and leaves valid and expired as before. At 390px there is no horizontal overflow and the title and badge stay on one line. The console had no error. Screenshots are kept in the run folder.
- QA plan: delivered as a comment on GitHub issue #51 (https://github.com/diego81b/teammanix/issues/51#issuecomment-7654907652), not as a file in the repository. The plan has one manual case: light theme and contrast of the amber Missing badge, not yet done by hand.

## Still open

Nothing from the ledger. All four questions (badge color, valid state, scope of the change, browser check) are answered, and the one constraint, the browser check required before closing, is resolved.

## Risks accepted for shipping

- Low: on the season roster, an injured player with a missing certificate shows two amber badges side by side. The only difference is the icon on the certificate badge. The browser check judged it readable as two separate flags.
- Low: contrast was judged by eye on the dark theme only, with no contrast tool and the light theme not opened.

## Areas that did not run

Requirements, architecture, security review, feature documentation and release planning did not run. The change has no API surface, and the project has no changelog.
