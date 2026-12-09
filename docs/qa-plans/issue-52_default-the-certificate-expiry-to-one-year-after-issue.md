# QA Plan — Default the certificate expiry to one year after issue

_Manual verification and its setup. Complements the acceptance criteria in this issue — it does not replace them: the `AC-n` list stays the developer's to satisfy._

## Core
**Fixes:** the admin no longer types the certificate expiry by hand: it is proposed as one year after the issue date.
**Must hold:** 1. a new form opens with today and today + 1 year, and typing an issue date moves the expiry (AC-1, AC-2) · 2. an expiry the admin typed is never overwritten (AC-3)
**Proved by:** MT1, MT2

## Preparation
none, the cases are steps only

## Manual Test Cases
| ID | Checks | Who | Setup | Preconditions | Steps | Expected result |
|----|--------|-----|-------|---------------|-------|-----------------|
| MT1 | AC-1, AC-2 | QA | Web app, desktop browser, club admin · repeat with: phone width | the page of an active person is open | 1. Press `Aggiungi certificato` and read both dates. 2. Type 29/02/2028 in `Data di emissione` and read `Data di scadenza`. | after 1: issue date is today, expiry is today + 1 year; after 2: expiry shows 28/02/2029 |
| MT2 | AC-3 | QA | Web app, desktop browser, club admin | the page of an active person is open | 1. Press `Aggiungi certificato`, set `Data di scadenza` to 01/06/2030. 2. Change `Data di emissione` to 15/03/2026 and read the expiry. 3. Press `Salva` and read the list. | after 2: expiry stays 01/06/2030; after 3: list shows `scade il` 1 Jun 2030 |
| MT3 | AC-3 | QA | Web app, desktop browser, club admin | the person has a saved certificate with a known expiry | 1. Open the certificate's actions menu, press `Modifica certificato`. 2. Change `Data di emissione` by one day and read the expiry. | expiry still shows the saved date |

## Regression Retests
none, the existing case below covers the only screen that uses the form

## Existing Manual Cases to Re-run
| QA ID | Case | Setup | Preconditions | Steps | Expected |
|-------|------|-------|---------------|-------|----------|
| QA-8 | a staff-only person's certificate can be added, edited and deleted from the person page, with its state shown | Web app, desktop browser, club admin; prepared by a developer: a test club with a team, an active season and a person enrolled only as staff, no certificate · repeat with: phone width | the staff-only person has no certificate | 1. Open the person's page, press Aggiungi certificato, fill the form, save. 2. Open the certificate's actions menu, set the expiry 10 days from today, save and read the badge. 3. Delete the certificate, confirm and read the list and the badge. | after 2: the badge shows the expiring state; after 3: the list is empty and the badge shows the missing state |

