// Screenshots for the user guide (repository choreion-docs): every shot in Italian and English,
// saved as <out>/<lang>/<device>/<name>.png (out = SCREENSHOTS_OUT or ./screenshots-out).
// The guide refers to them as ![...](screenshots/<device>/<name>.png).
import { devices, type Page } from '@playwright/test'
import { join } from 'node:path'
import { Api } from '../support/api'
import { ADMIN, GUIDE_URL } from '../support/env'
import { signIn, openProject, expect, test } from '../support/fixtures'
import { translator, type Lang } from '../support/i18n'

const OUT = process.env.SCREENSHOTS_OUT ?? join(import.meta.dirname, '..', 'screenshots-out')
const LANGS: Lang[] = ['it', 'en']

type T = ReturnType<typeof translator>
interface Shot {
  name: string
  device: 'desktop' | 'mobile'
  who: 'admin' | 'editor' | 'athlete' | null
  /** Brings the page to the state to capture; returns an element to capture instead of the page. */
  run: (page: Page, t: T, projectId: string) => Promise<ReturnType<Page['locator']> | void>
}

async function stepTo(page: Page, t: T, steps: number) {
  for (let i = 0; i < steps; i++) await page.getByRole('button', { name: t('editor.next') }).click()
}

/** The introduction of the first access (#55), opened again from the user menu, at a card. */
async function openIntroduction(page: Page, t: T, card: number) {
  await page.goto('/')
  await page.getByRole('button', { name: t('auth.profile') }).click()
  await page.getByRole('menuitem', { name: t('onboarding.menu') }).click()
  const dialog = page.getByRole('dialog')
  for (let i = 0; i < card; i++)
    await dialog.getByRole('button', { name: t('onboarding.next') }).click()
  return dialog
}

const SHOTS: Shot[] = [
  {
    name: 'login',
    device: 'desktop',
    who: null,
    run: (page) => page.goto('/login').then(() => {}),
  },
  {
    name: 'projects',
    device: 'desktop',
    who: 'admin',
    run: async (page, t) => {
      await page.goto('/')
      await expect(page.getByText('Spettacolo di prova')).toBeVisible()
      await page.getByRole('heading', { name: t('projects.title') }).waitFor()
    },
  },
  {
    name: 'playback',
    device: 'desktop',
    who: 'admin',
    run: async (page, t, id) => {
      await openProject(page, id, 'Aurora', 'Insieme')
      await page.getByLabel(t('playback.paths')).check()
      await stepTo(page, t, 14)
    },
  },
  {
    name: 'view-athlete',
    device: 'desktop',
    who: 'athlete',
    run: async (page, t, id) => {
      await openProject(page, id, 'Vento di Levante', 'Onda')
      await stepTo(page, t, 10)
    },
  },
  {
    name: 'view-free',
    device: 'desktop',
    who: 'admin',
    run: async (page, t, id) => {
      await openProject(page, id, 'Tramontana', 'Cerchio')
      await page.getByRole('button', { name: t('playback.views.free'), exact: true }).click()
      await page.getByRole('button', { name: t('playback.rotateLeft') }).click()
      await stepTo(page, t, 8)
    },
  },
  {
    name: 'editor',
    device: 'desktop',
    who: 'editor',
    run: async (page, t, id) => {
      await openProject(page, id, 'Aurora', 'Insieme')
      await page.getByRole('button', { name: t('project.modes.edit'), exact: true }).click()
      await page.getByText('Bruno', { exact: true }).click()
      await page.getByRole('button', { name: t('editor.tools.steps') }).waitFor()
    },
  },
  {
    name: 'distribute',
    device: 'desktop',
    who: 'editor',
    run: async (page, t, id) => {
      await openProject(page, id, 'Aurora', 'Insieme')
      await page.getByRole('button', { name: t('project.modes.edit'), exact: true }).click()
      await page.getByText('Bruno', { exact: true }).click()
      await page.getByRole('button', { name: t('editor.actions.button') }).click()
      await page.getByRole('menuitem', { name: new RegExp(t('editor.actions.distribute')) }).click()
      return page.getByRole('dialog')
    },
  },
  {
    name: 'export',
    device: 'desktop',
    who: 'athlete',
    run: async (page, t, id) => {
      await openProject(page, id, 'Tramontana')
      await page.getByRole('button', { name: t('export.button') }).click()
      return page.getByRole('dialog')
    },
  },
  {
    name: 'members',
    device: 'desktop',
    who: 'admin',
    run: async (page, t, id) => {
      await openProject(page, id)
      await page.getByRole('button', { name: t('project.menu.label') }).click()
      await page.getByRole('menuitem', { name: t('project.menu.members') }).click()
      return page.getByRole('dialog')
    },
  },
  {
    name: 'invite',
    device: 'mobile',
    who: null,
    run: async (page, t, id) => {
      const owner = await Api.login(ADMIN.email, ADMIN.password)
      const document = await owner.get<{ athletes: Array<{ id: string; initial: string }> }>(
        `/projects/${id}/document`,
      )
      const athlete = document.athletes.find((a) => a.initial === 'Gi')
      const { link } = await owner.call<{ link: string }>('POST', `/projects/${id}/invitations`, {
        role: 'ATHLETE',
        athleteId: athlete?.id,
      })
      await page.goto(new URL(link).pathname)
      await page.getByRole('link', { name: t('invite.signIn') }).waitFor()
    },
  },
  {
    name: 'register',
    device: 'mobile',
    who: null,
    run: async (page, t) => {
      const owner = await Api.login(ADMIN.email, ADMIN.password)
      await owner.call('PUT', '/admin/settings', { guideUrl: GUIDE_URL, registrationEnabled: true })
      try {
        await page.goto('/register')
        await page.getByRole('button', { name: t('register.submit') }).waitFor()
      } finally {
        await owner.call('PUT', '/admin/settings', { guideUrl: GUIDE_URL })
      }
    },
  },
  {
    name: 'admin-projects',
    device: 'desktop',
    who: 'admin',
    run: async (page, t) => {
      await page.goto('/admin/projects')
      await page.getByRole('heading', { name: t('admin.projects.title') }).waitFor()
      await expect(page.getByText('Spettacolo di prova')).toBeVisible()
    },
  },
  {
    name: 'admin-users',
    device: 'desktop',
    who: 'admin',
    run: async (page, t) => {
      await page.goto('/admin/users')
      await page.getByRole('heading', { name: t('admin.users.title') }).waitFor()
    },
  },
  {
    name: 'onboarding-athlete',
    device: 'desktop',
    who: 'athlete',
    run: (page, t) => openIntroduction(page, t, 2),
  },
  {
    name: 'onboarding-editor',
    device: 'desktop',
    who: 'editor',
    run: (page, t) => openIntroduction(page, t, 4),
  },
  {
    name: 'onboarding',
    device: 'mobile',
    who: 'athlete',
    run: (page, t) => openIntroduction(page, t, 0),
  },
  {
    name: 'admin-settings',
    device: 'desktop',
    who: 'admin',
    run: async (page, t) => {
      await page.goto('/admin/settings')
      await page.getByRole('heading', { name: t('admin.settings.title') }).waitFor()
    },
  },
  {
    name: 'projects',
    device: 'mobile',
    who: 'athlete',
    run: async (page) => {
      await page.goto('/')
      await expect(page.getByText('Spettacolo di prova')).toBeVisible()
    },
  },
  {
    name: 'playback',
    device: 'mobile',
    who: 'athlete',
    run: async (page, t, id) => {
      await openProject(page, id, 'Aurora')
      await stepTo(page, t, 12)
      // Choosing the piece scrolled down to the list: back to the field.
      await page
        .locator('canvas')
        .first()
        .evaluate((el) => el.scrollIntoView({ block: 'start' }))
    },
  },
]

for (const lang of LANGS) {
  for (const shot of SHOTS) {
    test.describe(`${lang} ${shot.device}`, () => {
      test.use(
        shot.device === 'mobile'
          ? (({ defaultBrowserType: _, ...pixel }) => ({ ...pixel, deviceScaleFactor: 2 }))(
              devices['Pixel 7'],
            )
          : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
      )
      test(shot.name, async ({ page, seed }) => {
        await page.addInitScript((value) => localStorage.setItem('choreion.language', value), lang)
        if (shot.who) await signIn(page, shot.who)
        const target = await shot.run(page, translator(lang), seed.projectId)
        await page.waitForLoadState('networkidle')
        // Let transitions and the canvas settle.
        await page.waitForTimeout(400)
        const path = join(OUT, lang, shot.device, `${shot.name}.png`)
        await (target ?? page).screenshot({ path, animations: 'disabled' })
      })
    })
  }
}
