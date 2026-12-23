import { expect, test } from '@playwright/test'
import { call, useSession, verifiedSession, type SessionDto } from './api'
import { go, uniqueEmail } from './helpers'

test('a new club starts from the first steps, and Calendar appears with the first team without a reload', async ({ page }) => {
  const account = await verifiedSession(uniqueEmail('first-steps'))
  await useSession(page, await call<SessionDto>('POST', '/club', account.accessToken, { name: 'ASD Primi Passi', acceptDpa: true }))
  await go(page, '/')

  const steps = page.getByRole('region', { name: 'Primi passi' })
  await expect(steps.getByRole('listitem')).toHaveCount(3)
  await expect(steps.getByRole('listitem').nth(1)).toHaveAttribute('aria-disabled', 'true')

  const nav = page.getByRole('navigation', { name: 'Navigazione principale' })
  const calendar = nav.first().getByRole('link', { name: 'Calendario' })
  await expect(nav.first().getByRole('link', { name: 'Squadre' })).toBeVisible()
  await expect(calendar).toHaveCount(0)
  const desktop = page.viewportSize()!
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(nav.getByRole('link')).toHaveText(['Home', 'Squadre', 'Persone'])
  await page.setViewportSize(desktop)

  await page.evaluate(() => { (window as unknown as { sameDocument: boolean }).sameDocument = true })
  let sessionReads = 0
  page.on('request', (r) => { if (new URL(r.url()).pathname.endsWith('/auth/me')) sessionReads++ })

  await steps.getByRole('link', { name: 'Crea una squadra' }).click()
  await page.getByRole('button', { name: 'Nuova squadra' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nuova squadra' })
  await dialog.getByRole('combobox', { name: /^Sport/ }).click()
  await page.getByRole('option', { name: 'Calcio', exact: true }).click()
  await dialog.getByRole('textbox', { name: /^Nome/ }).fill('Under 15')
  await dialog.getByRole('button', { name: 'Crea' }).click()
  await page.getByRole('dialog', { name: 'Ruoli suggeriti per Calcio' }).getByRole('button', { name: 'Non ora' }).click()

  await expect(calendar).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(nav.getByRole('link')).toHaveText(['Home', 'Calendario', 'Squadre', 'Persone'])
  expect(await page.evaluate(() => (window as unknown as { sameDocument?: boolean }).sameDocument)).toBe(true)
  expect(sessionReads).toBe(0)
})

test('Calendar appears with the first team even when the sport profiles cannot be read', async ({ page }) => {
  const account = await verifiedSession(uniqueEmail('first-steps-noprofiles'))
  const session = await call<SessionDto>('POST', '/club', account.accessToken, { name: 'ASD Senza Profili', acceptDpa: true })
  await useSession(page, session)
  await page.route('**/api/sport-profiles', route => route.abort())
  await go(page, '/')

  await expect(page.getByRole('region', { name: 'Primi passi' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Navigazione principale' }).first()
  const calendar = nav.getByRole('link', { name: 'Calendario' })
  await expect(calendar).toHaveCount(0)

  await call('POST', '/teams', session.accessToken, { name: 'Under 15', sportProfile: 'football' })
  await nav.getByRole('link', { name: 'Squadre' }).click()
  await expect(page.getByRole('heading', { name: 'Under 15' })).toBeVisible()
  await expect(calendar).toBeVisible()
})
