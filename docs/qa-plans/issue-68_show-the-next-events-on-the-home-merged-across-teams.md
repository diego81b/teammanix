# QA Plan — Show the next events on the home, merged across teams

_Manual verification and its setup. Complements the acceptance criteria in this issue — it does not replace them: the `AC-n` list stays the developer's to satisfy._

## Core
**Fixes:** the home shows the next events of the user's teams as one list of up to five, each naming its team, in place of the single next-event card.
**Must hold:** 1. at most five upcoming events, merged across the user's teams, each naming its team (AC-9, AC-10) · 2. a failed events read shows its own error and retry and leaves the rest of the home working (AC-6) · 3. the home shows no calendar view (AC-11)
**Proved by:** MT1, MT2, MT3

## Preparation
| Need | For | Done by |
|------|-----|---------|
| one club with a club admin account, a staff account in two teams, and a player account in one of those teams | MT1, MT2, MT3, EC1 | developer |
| upcoming events in an active season: at least six in the staff's two teams, five in the player's team, one running now, one with a venue and an away match, one team whose name is about 40 characters, and one event in a team the staff account is not in | MT1, MT2, EC1 | developer |
| the next-events read fails on its first load (the request and its automatic retry) and works on later loads; set again before each run of MT3 | MT3 | developer |

## Manual Test Cases
| ID | Checks | Who | Setup | Preconditions | Steps | Expected result |
|----|--------|-----|-------|---------------|-------|-----------------|
| MT1 | AC-9, AC-10, AC-11 | QA + prep | Desktop: web app in a desktop browser · staff account in two teams · standard config · repeat with: admin account, player account | signed in with the account of the variant; Preparation in place | 1. Open the home page. 2. Read the next-events block. 3. Scroll to the bottom of the page and read it. | after 2: at most five rows, in date order, each naming its team; after 3: no calendar grid, only the calendar button under the list |
| MT2 | AC-10, AC-11 | QA + prep | Phone: web app in a phone browser, 390 px · staff account in two teams · repeat with: admin, player accounts | signed in with the account of the variant; Preparation in place | 1. Open the home page. 2. Read the next-events block and each row. 3. Scroll to the bottom of the page and read it. | after 2: rows fit the screen, long names wrap, no sideways scroll; after 3: calendar button under the list, no calendar grid |
| MT3 | AC-6 | QA + prep | Desktop: web app in a desktop browser · staff account in two teams · repeat with: phone browser at 390 px | signed in with the staff account; the first events read fails (Preparation) | 1. Open the home page and read the greeting. 2. Read the next-events block. 3. Press the retry button in that block and read the list. | after 2: the block shows an error with a retry button and the greeting stays; the calendar button under the list is hidden while the error shows; after 3: rows and the calendar button appear, no error |

## Expected Behaviour Changes
| What you will see | Why it is intended | Case |
|-------------------|--------------------|------|
| a list of up to five upcoming events, merged across your teams, instead of one next-event card | the home shows what is coming across every team the user belongs to | MT1 |
| a failed events read shows its own error and a retry button; the greeting and the Calendar menu entry stay, the calendar button under the list returns with the list | a failing block must not take the rest of the home down | MT3 |
| only five events show, even when more are planned | the home is a short list; the calendar shows the rest | MT1 |

## Exploratory Charters
| ID | Area | Mission | What counts as a finding |
|----|------|---------|--------------------------|
| EC1 | home rows against the calendar | With the staff account, compare each home row with its event in the calendar: day, start and end, venue, home or away, team name. Open one row for an event running now. | a field that differs from the calendar or is missing, a row that opens another season's calendar, or a running event missing from the list |

## Existing Manual Cases to Re-run
| QA ID | Case | Setup | Preconditions | Steps | Expected |
|-------|------|-------|---------------|-------|----------|
| QA-15 | the contact hint wraps to two lines in the single-column person form without moving a field, and the no-contact error takes its place | Web app, club admin, browser window 320px wide (or phone at 200% text size) · repeat with: Italian, English, French | the People page is open | 1. Press `Nuova persona` and read where the contact hint sits. 2. Type only a name, press save and read the hint block. | after 1: hint wraps to two lines, no field overlaps or moves; after 2: error replaces the hint, no field moves, form stays open |
| QA-18 | the settings index and section titles stay readable under the top bar on a real tablet | iPad in landscape, at least 1024px wide · web app added to the Home Screen · club admin | enough staff roles for `Impostazioni` to scroll | 1. Open `Impostazioni`, scroll to the bottom and read the index. 2. Tap `Certificati medici` in the index and read the section title. | after 1: the index stays in view, every entry readable; after 2: the section title is readable below the top bar |

