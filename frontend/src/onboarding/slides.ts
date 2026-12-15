import type { User } from '../api/types'

/** One card of the introduction: texts in i18n `onboarding.slides.<id>` (title, text, points). */
export interface Slide {
  id: string
  icon: SlideIcon
}
export type SlideIcon =
  | 'welcome'
  | 'playback'
  | 'views'
  | 'phone'
  | 'video'
  | 'project'
  | 'tempo'
  | 'edit'
  | 'draw'
  | 'distribute'
  | 'warnings'
  | 'versions'
  | 'admin'
  | 'ready'

const ATHLETE: Slide[] = [
  { id: 'welcomeAthlete', icon: 'welcome' },
  { id: 'playback', icon: 'playback' },
  { id: 'views', icon: 'views' },
  { id: 'phone', icon: 'phone' },
  { id: 'video', icon: 'video' },
]

const EDITOR: Slide[] = [
  { id: 'welcomeEditor', icon: 'welcome' },
  { id: 'project', icon: 'project' },
  { id: 'tempo', icon: 'tempo' },
  { id: 'edit', icon: 'edit' },
  { id: 'draw', icon: 'draw' },
  { id: 'distribute', icon: 'distribute' },
  { id: 'warnings', icon: 'warnings' },
  { id: 'versions', icon: 'versions' },
  { id: 'playbackEditor', icon: 'playback' },
]

/**
 * Cards of the introduction (#55): athletes consult; whoever owns or edits a project (#91) also
 * designs; admins also manage the platform.
 */
export function slidesFor(user: Pick<User, 'role' | 'editsProjects'>): Slide[] {
  const ready: Slide = { id: 'ready', icon: 'ready' }
  if (user.role === 'ADMIN') return [...EDITOR, { id: 'admin', icon: 'admin' }, ready]
  if (user.editsProjects) return [...EDITOR, ready]
  return [...ATHLETE, ready]
}
