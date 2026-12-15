import { Api } from '../support/api'
import { ADMIN } from '../support/env'
import { expect, signIn, test } from '../support/fixtures'

test('a new athlete gets the introduction once, the next access goes straight in', async ({
  page,
}) => {
  const admin = await Api.login(ADMIN.email, ADMIN.password)
  const email = `nuovo-${Date.now()}@e2e.local`
  await admin.call('POST', '/admin/users', {
    email,
    fullName: 'Nora Nuova',
    role: 'USER',
    password: 'e2e-password-123',
  })

  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('e2e-password-123')
  await page.getByRole('button', { name: 'Accedi' }).click()
  // The name of the dialog is the title of the current card.
  await expect(page.getByRole('dialog', { name: 'Benvenuto in Choreion, Nora!' })).toBeVisible()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: /Avanti/ }).click()
  await expect(dialog.getByRole('heading', { name: 'Rivedi ogni movimento' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Salta' }).click()
  await expect(dialog).toBeHidden()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Progetti' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('the introduction can be opened again from the user menu', async ({ page }) => {
  await signIn(page, 'editor')
  await page.goto('/')
  await page.getByRole('button', { name: 'Profilo' }).click()
  await page.getByRole('menuitem', { name: 'Introduzione' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('1 di 10')).toBeVisible()
  await expect(dialog.getByRole('heading', { name: /Strumenti di disegno/ })).toHaveCount(0)
  for (let i = 0; i < 4; i++) await dialog.getByRole('button', { name: /Avanti/ }).click()
  await expect(dialog.getByRole('heading', { name: 'Strumenti di disegno' })).toBeVisible()
})
