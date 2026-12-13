import { signIn, expect, test } from '../support/fixtures'

test('on a phone the athlete plays the choreography, read-only', async ({ page, seed }) => {
  await signIn(page, 'athlete')
  await page.goto(`/projects/${seed.projectId}`)
  await page.getByText('Aurora', { exact: true }).first().click()
  await expect(page.getByRole('button', { name: 'Atleta', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const counter = page.getByTestId('playback-counter')
  await page.getByRole('button', { name: 'Riproduci' }).click()
  await expect(counter).toContainText(/Passo lento [3-9]/, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Pausa' }).click()
  await expect(page.getByRole('button', { name: 'Modifica', exact: true })).toHaveCount(0)
})

test('an editor on a phone gets playback only', async ({ page, seed }) => {
  await signIn(page, 'editor')
  await page.goto(`/projects/${seed.projectId}`)
  await expect(
    page.getByText('Su questo schermo è disponibile solo la riproduzione.'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Modifica', exact: true })).toHaveCount(0)
})
