import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { systemApi } from '../api/endpoints'
import { topicUrl, type TopicId } from './topics'

/**
 * Link builder for the user guide, or null when the deployment has no guide site
 * (CHOREION_GUIDE_URL, exposed by /api/system/info): then no guide links are shown.
 */
export function useGuide(): ((topic?: TopicId) => string) | null {
  const { i18n } = useTranslation()
  const info = useQuery({
    queryKey: ['system-info'],
    queryFn: ({ signal }) => systemApi.info(signal),
    staleTime: Infinity,
  })
  const base = info.data?.guideUrl
  return base ? (topic) => topicUrl(base, i18n.language, topic) : null
}
