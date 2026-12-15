import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

const FILES = {
  // Full logo (#82): the C is a herald trumpet with the snare sticks crossed behind it.
  full: '/brand/logo.svg',
  // Plain "Choreion" for the app bar and the menu, where the instruments would be too small.
  bar: '/brand/wordmark-white.svg',
  menu: '/brand/wordmark.svg',
} as const

/** The Choreion logo. Files in public/brand/, built by design/logo/build_logo.py. */
export function Logo({ height, variant }: { height: number; variant: keyof typeof FILES }) {
  const { t } = useTranslation()
  return (
    <Box
      component="img"
      src={FILES[variant]}
      alt={t('app.title')}
      sx={{ height, width: 'auto', display: 'block' }}
    />
  )
}
