// Topics of the user guide, published as a separate site (repository choreion-docs, #49): the app
// only links to them, as `<guide url>/#/<lang>/<topic>`. The ids must exist in that repository
// (src/topics.ts there); titles for the tooltips are in i18n `help.topics.<id>`.
export const TOPICS = [
  'start',
  'roles',
  'plans',
  'playback',
  'views',
  'export',
  'mobile',
  'editing',
  'pieces',
  'choreographies',
  'athletes',
  'drawing',
  'distribute',
  'warnings',
  'versions',
  'project-settings',
  'admin',
  'glossary',
] as const

export type TopicId = (typeof TOPICS)[number]

/** Link to a topic of the guide in the given language (Italian unless English). */
export function topicUrl(guideUrl: string, lang: string, topic: TopicId = 'start'): string {
  return `${guideUrl.replace(/\/+$/, '')}/#/${lang.startsWith('en') ? 'en' : 'it'}/${topic}`
}
