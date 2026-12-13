import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

/**
 * The Choreion wordmark (#59): the syllable "io" drawn as a herald trumpet and a drum. Files in
 * public/brand/, built by design/logo/build_logo.py. `white` for dark backgrounds (the app bar).
 */
export function Logo({ height, variant = 'navy' }: { height: number; variant?: 'navy' | 'white' }) {
  const { t } = useTranslation()
  return (
    <Box
      component="img"
      src={variant === 'white' ? '/brand/logo-white.svg' : '/brand/logo.svg'}
      alt={t('app.title')}
      sx={{ height, width: 'auto', display: 'block' }}
    />
  )
}
