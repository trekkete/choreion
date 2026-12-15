import { Api } from '../support/api'
import { ADMIN } from '../support/env'
import { expect, test } from '../support/fixtures'

// License limits (#92): a trial allows one project; without a license it stays, read-only.
test('a trial user creates one project, which stays read-only when the license ends', async ({
  page,
}) => {
  const admin = await Api.login(ADMIN.email, ADMIN.password)
  const email = `prova-${Date.now()}@e2e.local`
  const { id: userId } = await admin.call<{ id: string }>('POST', '/admin/users', {
    email,
    fullName: 'Paola Prova',
    role: 'USER',
    password: 'e2e-password-123',
  })
  const { id: licenseId } = await admin.call<{ id: string }>('POST', '/admin/licenses', {
    userId,
    plan: 'TRIAL',
    maxProjects: 1,
  })
  const user = await Api.login(email, 'e2e-password-123')
  await user.call('POST', '/auth/onboarding-seen')
  let projectId = ''
  try {
    const r = await page.request.post('/api/auth/login', {
      data: { email, password: 'e2e-password-123' },
    })
    const { token } = (await r.json()) as { token: string }
    await page.addInitScript((value) => localStorage.setItem('choreion.token', value), token)

    await page.goto('/')
    await expect(page.getByText(/Piano Prova: 0 di 1 progetti attivi/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Importa file' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Nuovo progetto' }).click()
    await page.getByLabel('Nome').fill('Il mio primo spettacolo')
    await page.getByRole('button', { name: 'Crea' }).click()
    await expect(page).toHaveURL(/\/projects\//)
    projectId = page.url().split('/projects/')[1]

    await page.goto('/')
    await expect(page.getByText(/1 di 1 progetti attivi/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nuovo progetto' })).toHaveCount(0)

    await admin.call('POST', `/admin/licenses/${licenseId}/revoke`)
    await page.goto(`/projects/${projectId}`)
    await expect(
      page.getByText(/Progetto bloccato: la licenza di Paola Prova non è attiva/),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Modifica', exact: true })).toHaveCount(0)
  } finally {
    if (projectId) await user.call('DELETE', `/projects/${projectId}`)
    await admin.call('DELETE', `/admin/users/${userId}`)
  }
})

// Registration (#94): a user without a license starts the free trial from the project list.
test('a user without a license starts the trial once', async ({ page }) => {
  const admin = await Api.login(ADMIN.email, ADMIN.password)
  const email = `trial-${Date.now()}@e2e.local`
  const { id: userId } = await admin.call<{ id: string }>('POST', '/admin/users', {
    email,
    fullName: 'Tina Trial',
    role: 'USER',
    password: 'e2e-password-123',
  })
  const user = await Api.login(email, 'e2e-password-123')
  await user.call('POST', '/auth/onboarding-seen')
  try {
    const r = await page.request.post('/api/auth/login', {
      data: { email, password: 'e2e-password-123' },
    })
    const { token } = (await r.json()) as { token: string }
    await page.addInitScript((value) => localStorage.setItem('choreion.token', value), token)
    await page.goto('/')
    await page.getByRole('button', { name: 'Attiva la prova' }).click()
    await expect(page.getByText(/Piano Prova: 0 di 1 progetti attivi/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nuovo progetto' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Attiva la prova' })).toHaveCount(0)
  } finally {
    await admin.call('DELETE', `/admin/users/${userId}`)
  }
})
