import { defineConfig, devices } from '@playwright/test'
import { BASE_URL } from './support/env'

// Local runs can reuse an installed Chromium (CHROMIUM_PATH=/usr/bin/chromium); CI installs
// Playwright's own with `npx playwright install --with-deps chromium`.
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}

export default defineConfig({
  // The tests share one seeded project (and its edit lock): run them one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './support/seed.ts',
  use: {
    baseURL: BASE_URL,
    locale: 'it-IT',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions,
  },
  projects: [
    {
      name: 'desktop',
      testDir: './tests',
      testIgnore: /mobile\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions },
    },
    {
      name: 'mobile',
      testDir: './tests',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['Pixel 7'], launchOptions },
    },
    {
      // Guide screenshots (it/en, desktop/mobile) → screenshots-out/<lang>/<device>/<name>.png
      name: 'screenshots',
      testDir: './screenshots',
      use: { ...devices['Desktop Chrome'], launchOptions },
    },
  ],
})
