import { GUIDE_URL } from '../support/env'
import { signIn, expect, test } from '../support/fixtures'

test('the administrator changes the configuration from the app', async ({ page, browser }) => {
  const api = await signIn(page, 'admin')
  await page.goto('/admin/settings')
  const guide = page.getByLabel('Indirizzo della guida')
  await expect(guide).toHaveValue(GUIDE_URL)
  await guide.fill('https://guida.example.test')
  await page.getByRole('button', { name: 'Salva' }).click()
  await expect(page.getByText('Configurazione salvata')).toBeVisible()

  // Applied at once, without restarting: the guide link on the sign-in page follows.
  const { baseURL } = test.info().project.use
  const anonymous = await (await browser.newContext({ baseURL })).newPage()
  await anonymous.goto('/login')
  await expect(anonymous.getByRole('link', { name: 'Guida' })).toHaveAttribute(
    'href',
    'https://guida.example.test/#/it/start',
  )
  await anonymous.context().close()
  await api.call('PUT', '/admin/settings', { guideUrl: GUIDE_URL })
})
