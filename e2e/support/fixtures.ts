import { test as base, expect, type Page } from '@playwright/test'
import { Api } from './api'
import { ADMIN, PASSWORD, USERS, type UserKey } from './env'
import { seedState, type SeedState } from './seed'

type Who = UserKey | 'admin'

const credentials = (who: Who) =>
  who === 'admin' ? ADMIN : { email: USERS[who].email, password: PASSWORD }

/** Signs in through the API and stores the token where the app looks for it. */
export async function signIn(page: Page, who: Who): Promise<Api> {
  const { email, password } = credentials(who)
  const r = await page.request.post('/api/auth/login', { data: { email, password } })
  expect(r.ok(), `login ${email}`).toBe(true)
  const { token } = (await r.json()) as { token: string }
  await page.addInitScript((value) => localStorage.setItem('choreion.token', value), token)
  return new Api(token)
}

/** Opens the seeded project and selects a piece (and a choreography by name, if given). */
export async function openProject(
  page: Page,
  projectId: string,
  piece?: string,
  choreography?: string,
) {
  await page.goto(`/projects/${projectId}`)
  if (piece) await page.getByText(piece, { exact: true }).first().click()
  if (choreography) await page.getByText(new RegExp(`^\\d+\\. ${choreography}$`)).click()
}

export const test = base.extend<{ seed: SeedState }>({
  // eslint-disable-next-line no-empty-pattern
  seed: async ({}, use) => use(seedState()),
})
export { expect }
