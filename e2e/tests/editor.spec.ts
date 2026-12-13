import { positionsOf } from '../support/document'
import { signIn, openProject, expect, test } from '../support/fixtures'

test.describe.configure({ mode: 'serial' })

test('distributes a movement, saves it automatically and undoes it', async ({ page, seed }) => {
  const api = await signIn(page, 'editor')
  const bruno = seed.athletes['FLAG_BEARER|B']
  const original = await positionsOf(api, seed.projectId, 'Aurora', 'Insieme', bruno)
  expect(original).not.toBeNull()

  await openProject(page, seed.projectId, 'Aurora', 'Insieme')
  await page.getByRole('button', { name: 'Modifica', exact: true }).click()
  await page.getByText('Bruno', { exact: true }).click()
  await page.getByRole('button', { name: /^Distribuzione del movimento/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Distribuzione del movimento' })
  await dialog.getByRole('button', { name: 'Fine', exact: true }).click()
  await dialog.getByRole('button', { name: 'Applica' }).click()

  await expect
    .poll(() => positionsOf(api, seed.projectId, 'Aurora', 'Insieme', bruno), { timeout: 15_000 })
    .not.toEqual(original)
  const changed = (await positionsOf(api, seed.projectId, 'Aurora', 'Insieme', bruno))!
  // Same arrival, reached in the last part: the first positions stay at the start.
  expect(changed.at(-1)).toMatchObject({ x: original!.at(-1)!.x, y: original!.at(-1)!.y })
  expect(changed[1]).toMatchObject({ x: original![0].x, y: original![0].y })

  await page.keyboard.press('Control+z')
  await expect
    .poll(() => positionsOf(api, seed.projectId, 'Aurora', 'Insieme', bruno), { timeout: 15_000 })
    .toEqual(original)
})

test('draws a movement step by step', async ({ page, seed }) => {
  const api = await signIn(page, 'editor')
  const livia = seed.athletes['WIND|L']
  const before = await positionsOf(api, seed.projectId, 'Tramontana', 'Ventaglio', livia)

  await openProject(page, seed.projectId, 'Tramontana', 'Ventaglio')
  await page.getByRole('button', { name: 'Modifica', exact: true }).click()
  await page.getByText('Livia', { exact: true }).click()
  await page.getByRole('button', { name: 'Passo per passo' }).click()
  const canvas = page.locator('canvas').last()
  const box = (await canvas.boundingBox())!
  for (let i = 1; i <= 3; i++) {
    await page.mouse.click(box.x + box.width * (0.3 + 0.05 * i), box.y + box.height * 0.4)
  }
  await page.keyboard.press('Enter')

  await expect
    .poll(() => positionsOf(api, seed.projectId, 'Tramontana', 'Ventaglio', livia), {
      timeout: 15_000,
    })
    .not.toEqual(before)
  const drawn = (await positionsOf(api, seed.projectId, 'Tramontana', 'Ventaglio', livia))!
  // Continuity: the new path starts where the previous choreography ended.
  expect(drawn[0]).toMatchObject({ x: before![0].x, y: before![0].y })
})

test('only one editor at a time: the other sees the project read-only', async ({
  page: first,
  browser,
  seed,
}) => {
  const api = await signIn(first, 'editor')
  await openProject(first, seed.projectId, 'Aurora')
  await first.getByRole('button', { name: 'Modifica', exact: true }).click()
  await expect
    .poll(async () => JSON.stringify(await api.get(`/projects/${seed.projectId}/lock`)))
    .toContain('Elena Editor')

  const { baseURL, viewport } = test.info().project.use
  const second = await (await browser.newContext({ baseURL, viewport })).newPage()
  await signIn(second, 'editor2')
  await openProject(second, seed.projectId, 'Aurora')
  await expect(second.getByText('Elena Editor sta modificando questo progetto')).toBeVisible()
  await expect(second.getByRole('button', { name: 'Modifica', exact: true })).toBeDisabled()

  // Back to playback releases the lock.
  await first.getByRole('button', { name: 'Riproduzione', exact: true }).click()
  await second.reload()
  await expect(second.getByRole('button', { name: 'Modifica', exact: true })).toBeEnabled()
  await second.context().close()
})
