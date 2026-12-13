/** Where the stack started by `./stack.sh up` listens, and its bootstrap admin. */
export const BASE_URL =
  process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 18190}`
export const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@e2e.local',
  password: process.env.E2E_ADMIN_PASSWORD ?? 'e2e-admin-password',
}

/** Users created by the seed (see seed.ts). */
export const PASSWORD = 'e2e-password-123'
export const USERS = {
  editor: { email: 'editor@e2e.local', fullName: 'Elena Editor', role: 'EDITOR' },
  editor2: { email: 'editor2@e2e.local', fullName: 'Enrico Editor', role: 'EDITOR' },
  athlete: { email: 'livia@e2e.local', fullName: 'Livia Atleta', role: 'USER' },
} as const
export type UserKey = keyof typeof USERS

/** Guide site set by the seed on the Configuration page. */
export const GUIDE_URL = 'https://docs.example.test'

export const PROJECT_NAME = 'Spettacolo di prova'
/** The athlete user is linked to this athlete of the show. */
export const MAPPED_ATHLETE = 'WIND|L'
