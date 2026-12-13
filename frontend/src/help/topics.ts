// Topics of the user guide (#40, D75). The texts are Markdown files in content/<lang>/<topic>.md:
// the title of a topic is the first "# " heading of its file.

export const TOPIC_GROUPS = [
  { id: 'everyone', topics: ['start', 'roles', 'playback', 'views', 'export', 'mobile'] },
  {
    id: 'editors',
    topics: [
      'editing',
      'pieces',
      'choreographies',
      'athletes',
      'drawing',
      'distribute',
      'warnings',
      'versions',
      'project-settings',
    ],
  },
  { id: 'admins', topics: ['admin'] },
  { id: 'reference', topics: ['glossary'] },
] as const

export type TopicId = (typeof TOPIC_GROUPS)[number]['topics'][number]

export const TOPICS: TopicId[] = TOPIC_GROUPS.flatMap((g) => [...g.topics])

export const DEFAULT_TOPIC: TopicId = 'start'

const files = import.meta.glob<string>('./content/*/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const GUIDE_LANGUAGES = ['it', 'en'] as const

/** Markdown of a topic in the language (falls back to Italian). */
export function topicMarkdown(topic: TopicId, language: string): string {
  const lang = GUIDE_LANGUAGES.find((l) => language.startsWith(l)) ?? 'it'
  return files[`./content/${lang}/${topic}.md`] ?? files[`./content/it/${topic}.md`] ?? ''
}

export function topicTitle(topic: TopicId, language: string): string {
  const heading = topicMarkdown(topic, language).match(/^# (.+)$/m)
  return heading ? heading[1].trim() : topic
}

export function isTopic(value: string | undefined): value is TopicId {
  return !!value && (TOPICS as string[]).includes(value)
}

/** Path of a topic inside the app and in the standalone guide (same routes). */
export const topicPath = (topic: TopicId) => `/guida/${topic}`
