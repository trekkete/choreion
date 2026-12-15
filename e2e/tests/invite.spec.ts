import { Api } from '../support/api'
import { ADMIN } from '../support/env'
import { expect, test } from '../support/fixtures'

// Invitation links (#93): an athlete opens their link, signs in and lands in the show, linked.
test('an athlete joins the show from their invitation link', async ({ page, seed }) => {
  const owner = await Api.login(ADMIN.email, ADMIN.password)
  const email = `invitata-${Date.now()}@e2e.local`
  const { id: userId } = await owner.call<{ id: string }>('POST', '/admin/users', {
    email,
    fullName: 'Irene Invitata',
    role: 'USER',
    password: 'e2e-password-123',
  })
  const athlete = seed.athletes['FLAG_BEARER|I']
  const { link } = await owner.call<{ link: string }>(
    'POST',
    `/projects/${seed.projectId}/invitations`,
    { role: 'ATHLETE', athleteId: athlete },
  )
  try {
    await page.goto(new URL(link).pathname)
    await expect(page.getByText(/come atleta: Irene/)).toBeVisible()
    await page.getByRole('link', { name: 'Accedi per accettare' }).click()
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password').fill('e2e-password-123')
    await page.getByRole('button', { name: 'Accedi' }).click()
    // Back to the invitation, now signed in.
    await page.getByRole('button', { name: "Accetta l'invito" }).click()
    await expect(page).toHaveURL(new RegExp(`/projects/${seed.projectId}`))
    // The introduction of the first access opens: close it, then the athlete view follows her.
    await page.getByRole('dialog').getByRole('button', { name: 'Salta' }).click()
    await expect(page.getByRole('button', { name: 'Atleta', pressed: true })).toBeVisible()

    // The link was single use.
    await page.goto(new URL(link).pathname)
    await expect(page.getByText('Questo link è già stato usato.')).toBeVisible()
  } finally {
    await owner.call('DELETE', `/projects/${seed.projectId}/members/${userId}`)
    await owner.call('DELETE', `/admin/users/${userId}`)
  }
})
