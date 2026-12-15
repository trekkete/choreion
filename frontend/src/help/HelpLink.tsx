import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import { IconButton, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import type { TopicId } from './topics'
import { useGuide } from './useGuide'

/** "?" next to a feature: opens its section of the user guide site in a new tab. */
export function HelpLink({ topic, size = 'small' }: { topic: TopicId; size?: 'small' | 'medium' }) {
  const { t } = useTranslation()
  const guide = useGuide()
  if (!guide) return null
  const label = t('help.open', { title: t(`help.topics.${topic}`) })
  return (
    <Tooltip title={label}>
      <IconButton
        size={size}
        component="a"
        href={guide(topic)}
        target="_blank"
        rel="noopener"
        aria-label={label}
        sx={{ color: 'text.secondary' }}
      >
        <HelpOutlinedIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}
