import { expect, test } from '../support/fixtures'

test('the app can be installed: manifest, icons and service worker', async ({ page, request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect(manifest.headers()['content-type']).toContain('application/manifest+json')
  const body = (await manifest.json()) as {
    name: string
    display: string
    icons: Array<{ src: string; purpose: string }>
  }
  expect(body.name).toBe('Choreion')
  expect(body.display).toBe('standalone')
  expect(body.icons.map((i) => i.purpose)).toContain('maskable')
  for (const icon of body.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true)

  await page.goto('/login')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    /manifest\.webmanifest/,
  )
  // The service worker takes control of the interface; the API is never answered from its cache.
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toMatch(/\/$/)
  const api = await page.evaluate(async () =>
    (await fetch('/api/system/info')).headers.get('content-type'),
  )
  expect(api).toContain('application/json')
})
