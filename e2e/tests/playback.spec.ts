import { signIn, openProject, expect, test } from '../support/fixtures'

test('plays a piece and switches views', async ({ page, seed }) => {
  await signIn(page, 'admin')
  await openProject(page, seed.projectId, 'Aurora')
  const counter = page.getByTestId('playback-counter')
  await expect(counter).toContainText('Passo lento 0 · battito 0')
  await page.getByRole('button', { name: 'Riproduci' }).click()
  await expect(counter).toContainText(/Passo lento [3-9]/, { timeout: 15_000 })
  await page.getByRole('button', { name: 'Pausa' }).click()
  await page.getByRole('button', { name: "Stop (torna all'inizio)" }).click()
  await expect(counter).toContainText('Passo lento 0 · battito 0')

  for (const view of ['Atleta', 'Libera', 'Giuria']) {
    const toggle = page.getByRole('button', { name: view, exact: true })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  }
})

test('the athlete sees the project read-only, centred on their athlete', async ({ page, seed }) => {
  await signIn(page, 'athlete')
  await openProject(page, seed.projectId, 'Aurora')
  await expect(page.getByRole('button', { name: 'Atleta', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText('Livia').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Modifica', exact: true })).toHaveCount(0)
})
