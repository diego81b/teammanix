# QA Plan — Make the season name editable and drop the extra field (#47)

_Manual verification and its setup. Complements the acceptance criteria in this issue — it does not replace them: the `AC-n` list stays the developer's to satisfy._

## Core
**Fixes:** an admin could not rename a season after creating it, and the new-season form asked for a separate "campionato" field; the name now fills from the dates, a new `Rinomina` dialog changes it, and the extra field is gone.
**Must hold:** 1. the name fills as `2026/27` from the dates and a name typed by hand is kept (AC-1, AC-7) · 2. `Rinomina` changes the name of a draft or active season and the new name shows everywhere (AC-2) · 3. a closed season offers no rename and `Campionato` shows nowhere (AC-4, AC-5)
**Proved by:** MT1, MT2, MT3

## Preparation
| Need | For | Done by |
|------|-----|---------|
| web app and API running in development, a test club, signed in as its admin | MT1-MT5 | developer |
| Team A: a team with no season (create it in `Squadre`) | MT1 | tester |
| Team B: active season `2026/27`, 1 Sep 2026 to 30 Jun 2027, one player, no draft | MT2, MT4 | developer |
| Team C: a draft season, plus a closed season with the Campionato text `Girone A` stored | MT2, MT3, MT5 | developer |

## Manual Test Cases
| ID | Checks | Who | Setup | Preconditions | Steps | Expected result |
|----|--------|-----|-------|---------------|-------|-----------------|
| MT1 | AC-1, AC-5, AC-7 | QA | Web app, desktop browser, club admin · repeat with: Phone | Team A has no season. | 1. Open `Squadre`, press the new-season action of Team A, set Inizio 1 Sep 2026 and Fine 30 Jun 2027, read the form. 2. Replace Nome with `Elite`, set Fine to 30 Jun 2028, press `Crea`, read the page. | after 1: Nome shows `2026/27` and there is no Campionato field; after 2: the season page opens titled `Elite` with the period 1 Sep 2026 to 30 Jun 2028 |
| MT2 | AC-2 | QA + prep | Web app, desktop browser, club admin, Team B, see Preparation · repeat with: draft season of Team C | Team B has its active season. | 1. Open the season, press `Rinomina`, set Nome to `Campionato 3a categoria 2026/27`, press `Salva`, read the page title. 2. Open `Squadre` and read the season list of the team. | after 1: the dialog closes and the title shows the new name; after 2: the list shows the new name |
| MT3 | AC-4, AC-5 | QA + prep | Web app, desktop browser, club admin, Team C, see Preparation | Team C has a closed season with the Campionato text `Girone A`. | 1. Open `Squadre`, open the closed season of Team C, read the header buttons and the line under the title. | no `Rinomina` button, and the text `Girone A` shows nowhere on the page |
| MT4 | AC-8, AC-6, AC-5 | QA + prep | Web app, desktop browser, club admin, Team B, see Preparation | Team B has its active season and no draft. | 1. Open the season, press `Nuova stagione da questa`, `Avanti`, read the `Dati` step. 2. Set Fine to 1 Jun 2027 and read Nome. | after 1: Nome `2027/28`, Inizio 1 Jul 2027, Fine 30 Jun 2028, no Campionato field; after 2: Nome is empty |
| MT5 | AC-3, AC-10 | QA + prep | Web app, desktop browser, club admin, draft season of Team C, language Italian · repeat with: 61 characters in English, empty Nome in French | For the 61-character variant use `Regional championship under fifteen single group season 26/27`. | 1. Open the season, press `Rinomina`, set Nome to the variant, press `Salva`, read the message. 2. Press `Annulla` and read the season title. | after 1: dialog stays open, message `Da 1 a 60 caratteri` (en: `Between 1 and 60 characters`, fr: `Entre 1 et 60 caractères`); after 2: title unchanged |

## Expected Behaviour Changes
| What you will see | Why it is intended | Case |
|-------------------|--------------------|------|
| Nome fills from the dates in the new-season form and follows them until you type | the name is the period, typed names stay | MT1 |
| cloning proposes `2027/28`, not the old name or `2027/2028` | one short name format everywhere | MT4 |
| `Campionato` shows nowhere; texts already stored stay hidden | the extra field is dropped, the name can carry it | MT3 |

## Exploratory Charters
| ID | Area | Mission | What counts as a finding |
|----|------|---------|--------------------------|
| EC1 | season page and new-season form at phone width | Phone, 390 px wide: give Team B's season a 60-character name, read the season page header with `Rinomina` and its other buttons, open `Rinomina` and the new-season form, screenshot each for the card | text or buttons cut off or overlapping, a button too small to press, the name not wrapping, any Campionato wording |

## Existing Manual Cases to Re-run
| QA ID | Case | Setup | Preconditions | Steps | Expected |
|-------|------|-------|---------------|-------|----------|
| QA-3 | admin walk of Squadre, a season with its team roster and Persone at desktop and phone width | PC: web app, desktop browser 1920 wide, admin account; prepared by a developer: a test club with a team, an active season with players and an event · repeat with: Phone | Signed in as the club admin of the test club. | 1. Open Squadre and read where the content sits and how large the title is. 2. Open a season, then its team roster, and read the rows and the spacing. 3. Open Persone and read the names and the spacing between blocks. | after 1: content uses the width with even margins, nothing cut off; after 3: titles and names larger than before, no overlap |
| QA-6 | an overlapping new season is refused with the message in the user's language and nothing is saved | Web app, desktop browser, club admin; a test club whose team A has one active season, 1 Sep 2026 to 15 Jul 2027, and no draft · repeat with: Italian, English, French | team A has its active season and no draft | 1. Open Squadre and press the new-season action of team A. 2. Set the start date to 1 Jan 2027, save and read the message. | the form stays open with the overlap message in the chosen language, and no new season appears for team A |
| QA-7 | an overlapping clone from the wizard is refused and the source season stays active | Web app, desktop browser, club admin; a test club whose team B has one active season, 1 Sep 2026 to 15 Jul 2027, and no draft | team B has its active season and no draft | 1. Open the active season of team B and start the new-season wizard. 2. Set start date 1 Jan 2027, go to the summary, confirm and read the alert. 3. Open team B's season list and read the statuses. | after 2: the summary shows an alert with the overlap message; after 3: the season is still active and no new season is listed |
