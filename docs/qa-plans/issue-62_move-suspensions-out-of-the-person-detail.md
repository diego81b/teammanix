# QA Plan — Move suspensions out of the person detail

_Manual verification and its setup. Complements the acceptance criteria in this issue — it does not replace them: the `AC-n` list stays the developer's to satisfy._

## Core
**Fixes:** the person page no longer shows a person's suspensions; it shows one link per season to the team suspensions page.
**Must hold:** 1. no suspensions list on the person page, one link per season of teams with suspensions, each opening that season's page (AC-1, AC-2, AC-6) · 2. no link for a team without suspensions (AC-5) · 3. the link row fits a phone screen (AC-1)
**Proved by:** MT1, MT2, MT3

## Preparation
| Need | For | Done by |
|------|-----|---------|
| a club with team A (suspensions module on) and team B (suspensions module off); person P1 enrolled in team A in an active and a closed season, with one suspension; person P2 enrolled only in team B | MT1, MT2, MT3, RT1 | developer |
| team A and its seasons given long names (about 40 characters) | MT3 | developer |
| an admin account of that club | MT1, MT2, MT3, RT1 | tester |

## Manual Test Cases
| ID | Checks | Who | Setup | Preconditions | Steps | Expected result |
|----|--------|-----|-------|---------------|-------|-----------------|
| MT1 | AC-1, AC-2, AC-6 | QA + prep | web app in a desktop browser, club admin, see Preparation · repeat with: Italian, English, French | signed in as admin; person P1 exists | 1. Open the page of P1 and read the section below the enrollments. 2. Press the link of the active season and read the page. | after 1: no suspension cards, one link for the active season and one for the closed season; after 2: that season's team suspensions page opens, unfiltered |
| MT2 | AC-5 | QA + prep | web app in a desktop browser, club admin, see Preparation | signed in as admin; person P2 exists | 1. Open the page of P2 and read the page for any suspensions section or link. | no `Squalifiche` section, no link and no list on the page |
| MT3 | AC-1 | QA + prep | Phone: web app in the phone browser, club admin, see Preparation · repeat with: Italian, French | signed in as admin on a phone about 390px wide | 1. Open the page of P1 and scroll to the suspensions links. 2. Read each link's text and whether the page moves sideways. | each link is at least finger height, its text wraps onto more lines, nothing is cut off and the page does not scroll sideways |

## Expected Behaviour Changes
| What you will see | Why it is intended | Case |
|-------------------|--------------------|------|
| the person page no longer lists suspensions or lets you add one there | suspensions are read and added only on the team suspensions page | MT1 |
| the link opens the whole season page, not only that person | the team page has no person filter | MT1 |

## Regression Retests
| ID | Retest | Impact |
|----|--------|--------|
| RT1 | Web, admin: on the team A season suspensions page, add a suspension for a player and read the list | medium |

## Existing Manual Cases to Re-run
| QA ID | Case | Setup | Preconditions | Steps | Expected |
|-------|------|-------|---------------|-------|----------|
| QA-14 | on the person page the multi-team enrollment button shows with a free team and disappears right after the last free team is taken | Web app, desktop browser, club admin · repeat with: phone width | a club with one team with an active season; the person is not enrolled in it | 1. Open the person's page and read the `Iscrizioni` header. 2. Press `Iscrivi in più squadre`, pick the team, confirm and read the header. | after 1: the button is shown; after 2: the new enrollment is listed and the button is gone, with no page reload |
