import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import { IconButton, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { topicPath, topicTitle, type TopicId } from './topics'

/** "?" next to a feature: opens its section of the user guide in a new tab (#40). */
export function HelpLink({ topic, size = 'small' }: { topic: TopicId; size?: 'small' | 'medium' }) {
  const { t, i18n } = useTranslation()
  const label = t('help.open', { title: topicTitle(topic, i18n.language) })
  return (
    <Tooltip title={label}>
      <IconButton
        size={size}
        component="a"
        href={topicPath(topic)}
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
