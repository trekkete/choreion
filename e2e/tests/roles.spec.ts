import { Api } from '../support/api'
import { ADMIN } from '../support/env'
import { expect, signIn, test } from '../support/fixtures'

// Roles per project (#91): another administrator opens the show only once its owner approves.
test('an admin asks the owner for access to a project of someone else', async ({
  page,
  browser,
  seed,
}) => {
  const owner = await Api.login(ADMIN.email, ADMIN.password)
  const email = `admin2-${Date.now()}@e2e.local`
  const { id: otherId } = await owner.call<{ id: string }>('POST', '/admin/users', {
    email,
    fullName: 'Aldo Secondo',
    role: 'ADMIN',
    password: 'e2e-password-123',
  })
  const other = await Api.login(email, 'e2e-password-123')
  await other.call('POST', '/auth/onboarding-seen')

  try {
    // The other admin: the show is listed, not openable; asks with a reason.
    const { baseURL } = test.info().project.use
    const otherPage = await (await browser.newContext({ baseURL })).newPage()
    const r = await otherPage.request.post('/api/auth/login', {
      data: { email, password: 'e2e-password-123' },
    })
    const { token } = (await r.json()) as { token: string }
    await otherPage.addInitScript((value) => localStorage.setItem('choreion.token', value), token)
    await otherPage.goto('/admin/projects')
    const row = otherPage.getByRole('row', { name: /Spettacolo di prova/ })
    await row.getByRole('button', { name: 'Chiedi accesso' }).click()
    await otherPage.getByLabel('Motivo').fill('Verifica di una segnalazione')
    await otherPage.getByRole('button', { name: 'Invia richiesta' }).click()
    await expect(row.getByText('Richiesta in attesa')).toBeVisible()

    // The owner sees the request in the project and approves it.
    await signIn(page, 'admin')
    await page.goto(`/projects/${seed.projectId}`)
    await page.getByRole('button', { name: 'Vedi' }).click()
    const dialog = page.getByRole('dialog', { name: "Accessi dell'amministrazione" })
    await expect(dialog.getByText(/Verifica di una segnalazione/)).toBeVisible()
    await dialog.getByRole('button', { name: 'Approva' }).click()
    await expect(dialog.getByText(/Attivo fino al/)).toBeVisible()

    // Now the other admin opens it, and the owner can revoke.
    await otherPage.reload()
    await row.getByRole('button', { name: 'Apri' }).click()
    await expect(otherPage.getByText(/Accesso amministrativo approvato da/)).toBeVisible()
    await dialog.getByRole('button', { name: 'Revoca' }).click()
    await expect(dialog.getByText(/ha revocato/)).toBeVisible()
    // The other admin, still on the project, is told and taken back to the list (within the check).
    await expect(otherPage.getByText(/Non hai più accesso a questo progetto/)).toBeVisible({
      timeout: 25_000,
    })
    await expect(otherPage).toHaveURL(/\/$/)
    await otherPage.context().close()
  } finally {
    await owner.call('DELETE', `/admin/users/${otherId}`)
  }
})
