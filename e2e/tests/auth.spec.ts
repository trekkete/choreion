import { ADMIN, PROJECT_NAME } from '../support/env'
import { expect, test } from '../support/fixtures'

test('wrong password is refused, right one opens the projects', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
  await page.getByLabel('Email').fill(ADMIN.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Accedi' }).click()
  await expect(page.getByRole('alert')).toBeVisible()

  await page.getByLabel('Password').fill(ADMIN.password)
  await page.getByRole('button', { name: 'Accedi' }).click()
  await expect(page.getByRole('heading', { name: 'Progetti' })).toBeVisible()
  await expect(page.getByText(PROJECT_NAME)).toBeVisible()

  await page.getByRole('button', { name: 'Profilo' }).click()
  await page.getByRole('menuitem', { name: 'Esci' }).click()
  await expect(page).toHaveURL(/\/login/)
})

test('password recovery is reachable from the login page', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('link', { name: 'Password dimenticata?' }).click()
  await page.getByLabel('Email').fill('nobody@e2e.local')
  await page.getByRole('button', { name: 'Invia il link' }).click()
  await expect(page.getByText(/Se l'email è registrata/)).toBeVisible()
})

test('the guide opens the external site in the language of the app', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('link', { name: 'Guida' })).toHaveAttribute('href', /\/#\/it\/start$/)
})
