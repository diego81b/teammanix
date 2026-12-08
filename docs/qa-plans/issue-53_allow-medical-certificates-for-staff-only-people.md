# QA Plan — Allow medical certificates for staff-only people

_Manual verification and its setup. Complements the acceptance criteria in this issue — it does not replace them: the `AC-n` list stays the developer's to satisfy._

## Core
**Fixes:** a person enrolled only as staff could not get a medical certificate: the app refused it, so the Certificato medico panel on their page was unusable.
**Must hold:** 1. On a staff-only person's page a certificate can be added, edited and deleted, and its state is shown (AC-1, AC-2) · 2. A person who is player and staff keeps one certificate that counts for both (AC-4)
**Proved by:** MT1, MT2

## Preparation
| Need | For | Done by |
|------|-----|---------|
| test club with admin account, a team with an active season, and a person enrolled only as staff, no certificate | MT1, MT3 | developer |
| a person enrolled as player in one team and as staff in another, no certificate | MT2 | developer |

## Manual Test Cases
| ID | Checks | Who | Setup | Preconditions | Steps | Expected result |
|----|--------|-----|-------|---------------|-------|-----------------|
| MT1 | AC-1, AC-2 | QA + prep | web app, desktop browser, club admin, see Preparation · repeat with: phone width | the staff-only person has no certificate | 1. Open the person's page, press Aggiungi certificato, fill the form, save. 2. Open the certificate's actions menu, set the expiry 10 days from today, save and read the badge. 3. Delete the certificate, confirm and read the list and the badge. | after 2: the badge shows the expiring state; after 3: the list is empty and the badge shows the missing state |
| MT2 | AC-4 | QA + prep | web app, desktop browser, club admin, see Preparation | the player-and-staff person has no certificate | 1. Open the person's page, add a certificate expiring in 10 days, save and read the badge. 2. Open the roster of the team where they play and read the row's badge. | after 1: the badge shows the expiring state; after 2: the player row shows the same expiring badge |
| MT3 | AC-3 | QA + prep | web app, desktop browser, club admin, see Preparation | the staff-only person is enrolled in a team with an active season | 1. Open the staff-only person's page, add a certificate that expired last month, save and read the badge. 2. Open that team's season roster and read the staff row. | after 1: the badge shows the expired state; after 2: the staff row has no certificate badge and the player rows are unchanged |

## Expected Behaviour Changes
| What you will see | Why it is intended | Case |
|-------------------|--------------------|------|
| a staff-only person can now have a certificate; before, saving was refused with an error | the certificate is recorded for any person, but counts only for players | MT1 |
| an expired staff certificate shows on the person's page but nowhere in rosters or call-ups | staff are not judged on the certificate | MT3 |

## Regression Retests
| ID | Retest | Impact |
|----|--------|--------|
| RT1 | Web: on a player-only person's page, add a certificate, then delete it | medium |

## Existing Manual Cases to Re-run
| QA ID | Case | Setup | Preconditions | Steps | Expected |
|-------|------|-------|---------------|-------|----------|
| QA-7 | an overlapping clone from the wizard is refused and the source season stays active | Web app, desktop browser, club admin; a test club whose team B has one active season, 1 Sep 2026 to 15 Jul 2027, and no draft | team B has its active season and no draft | 1. Open the active season of team B and start the new-season wizard. 2. Set start date 1 Jan 2027, go to the summary, confirm and read the alert. 3. Open team B's season list and read the statuses. | after 2: the summary shows an alert with the overlap message; after 3: the season is still active and no new season is listed |
