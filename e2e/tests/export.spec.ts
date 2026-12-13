import { signIn, openProject, expect, test } from '../support/fixtures'

test('exports a choreography as an animated GIF', async ({ page, seed }) => {
  test.setTimeout(120_000)
  await signIn(page, 'athlete')
  // No native "save as" dialog in automation: the app falls back to a download.
  await page.addInitScript(() => {
    delete (window as { showSaveFilePicker?: unknown }).showSaveFilePicker
  })
  await openProject(page, seed.projectId, 'Tramontana', 'Cerchio')
  await page.getByRole('button', { name: 'Esporta video/GIF' }).click()
  const dialog = page.getByRole('dialog', { name: 'Esporta video o GIF' })
  await dialog.getByRole('combobox', { name: 'Cosa esportare' }).click()
  await page.getByRole('option', { name: /^Solo la coreografia/ }).click()
  await dialog.getByRole('combobox', { name: 'Formato' }).click()
  await page.getByRole('option', { name: 'GIF animata' }).click()
  await dialog.getByRole('combobox', { name: 'Dimensione' }).click()
  await page.getByRole('option', { name: /^Piccola/ }).click()

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 100_000 }),
    dialog.getByRole('button', { name: 'Esporta', exact: true }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/\.gif$/)
  const path = await download.path()
  const { statSync, readFileSync } = await import('node:fs')
  expect(statSync(path).size).toBeGreaterThan(10_000)
  expect(readFileSync(path).subarray(0, 6).toString('latin1')).toBe('GIF89a')
})
