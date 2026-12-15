// Global setup: loads the invented show (fixtures/show.json, see fixtures/generate.py) into a fresh
// project and creates the users of the tests. Runs before every `playwright test`, so that each
// run starts from the same data; the previous copy of the project is deleted.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Api, waitForStack } from './api'
import {
  ADMIN,
  GUIDE_URL,
  MAPPED_ATHLETE,
  PASSWORD,
  PROJECT_NAME,
  USERS,
  type UserKey,
} from './env'

const here = dirname(fileURLToPath(import.meta.url))
export const STATE_FILE = join(here, '..', '.state', 'seed.json')

interface Show {
  project: { name: string; description: string }
  athletes: Array<{ key: string; category: string; initial: string; name: string }>
  pieces: Array<{
    name: string
    section: string
    bpm: number
    lengthSteps: number
    flagBearersInvolved: boolean
    choreographies: Array<{
      name: string
      startStep: number
      lengthSteps: number
      windPace: string
      percussionPace: string
      flagBearerPace: string
      movements: Array<{
        athlete: string
        positions: Array<{ x: number; y: number; facing?: number }>
      }>
    }>
  }>
}

export interface SeedState {
  projectId: string
  users: Record<UserKey, { id: string; email: string; fullName: string }>
  athletes: Record<string, string>
}

async function ensureUser(admin: Api, key: UserKey) {
  const { email, fullName } = USERS[key]
  const spec = { email, fullName, role: 'USER' }
  const users = await admin.get<Array<{ id: string; email: string }>>('/admin/users')
  const existing = users.find((u) => u.email === spec.email)
  if (existing) {
    await admin.call('PUT', `/admin/users/${existing.id}`, { ...spec, enabled: true })
    await admin.call('PUT', `/admin/users/${existing.id}/password`, { password: PASSWORD })
    return { id: existing.id, ...spec }
  }
  const created = await admin.call<{ id: string }>('POST', '/admin/users', {
    ...spec,
    password: PASSWORD,
  })
  return { id: created.id, ...spec }
}

export default async function seed() {
  await waitForStack()
  const show = JSON.parse(readFileSync(join(here, '..', 'fixtures', 'show.json'), 'utf8')) as Show
  const admin = await Api.login(ADMIN.email, ADMIN.password)
  // Configuration page (#51): back to the defaults, with a guide site so that the links show.
  await admin.call('PUT', '/admin/settings', { guideUrl: GUIDE_URL })

  const projects = await admin.get<Array<{ id: string; name: string }>>('/projects')
  for (const old of projects.filter((p) => p.name === PROJECT_NAME)) {
    await admin.call('DELETE', `/projects/${old.id}/lock?force=true`).catch(() => undefined)
    await admin.call('DELETE', `/projects/${old.id}`)
  }
  const { id: projectId } = await admin.call<{ id: string }>('POST', '/projects', {
    name: PROJECT_NAME,
    description: show.project.description,
  })
  const p = (path: string) => `/projects/${projectId}${path}`
  await admin.call('POST', p('/lock'))

  const athletes: Record<string, string> = {}
  for (const a of show.athletes) {
    const created = await admin.call<{ id: string }>('POST', p('/athletes'), {
      name: a.name,
      initial: a.initial,
      category: a.category,
    })
    athletes[a.key] = created.id
  }
  for (const piece of show.pieces) {
    const { id: pieceId } = await admin.call<{ id: string }>('POST', p('/pieces'), {
      name: piece.name,
      section: piece.section,
      bpm: piece.bpm,
      lengthSteps: piece.lengthSteps,
      tempoChanges: [],
      flagBearersInvolved: piece.flagBearersInvolved,
    })
    for (const c of piece.choreographies) {
      const { id: choreographyId } = await admin.call<{ id: string }>(
        'POST',
        p(`/pieces/${pieceId}/choreographies`),
        {
          name: c.name,
          startStep: c.startStep,
          lengthSteps: c.lengthSteps,
          windPace: c.windPace,
          percussionPace: c.percussionPace,
          flagBearerPace: c.flagBearerPace,
        },
      )
      await admin.call('PUT', p(`/choreographies/${choreographyId}/movements`), {
        movements: c.movements.map((m) => ({
          athleteId: athletes[m.athlete],
          positions: m.positions,
        })),
      })
    }
  }
  await admin.call('DELETE', p('/lock'))

  const users = {} as SeedState['users']
  for (const key of Object.keys(USERS) as UserKey[]) {
    users[key] = await ensureUser(admin, key)
    await admin.call('POST', p('/members'), {
      email: USERS[key].email,
      role: USERS[key].projectRole,
    })
  }
  await admin.call('PUT', p(`/members/${users.athlete.id}/athlete`), {
    athleteId: athletes[MAPPED_ATHLETE],
  })
  // The introduction of the first access (#55) is covered by its own test: here it is already seen.
  await admin.call('POST', '/auth/onboarding-seen')
  for (const key of Object.keys(USERS) as UserKey[]) {
    await (await Api.login(USERS[key].email, PASSWORD)).call('POST', '/auth/onboarding-seen')
  }

  const state: SeedState = { projectId, users, athletes }
  mkdirSync(dirname(STATE_FILE), { recursive: true })
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2))
}

export function seedState(): SeedState {
  return JSON.parse(readFileSync(STATE_FILE, 'utf8')) as SeedState
}
