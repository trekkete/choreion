import { Alert, Box, Paper, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useSystemInfo } from '../app/useSystemInfo'
import { Logo } from '../components/Logo'

/**
 * Terms of use and privacy notice (#94). DRAFT texts (i18n `legal.<doc>`): they must be replaced by
 * the final ones before opening registration in production (docs/legal-production.md), changing
 * Terms.VERSION in the backend at the same time.
 */
export function LegalPage({ doc }: { doc: 'terms' | 'privacy' }) {
  const { t } = useTranslation()
  const info = useSystemInfo()
  const sections = t(`legal.${doc}.sections`, { returnObjects: true, defaultValue: [] }) as Array<{
    title: string
    text: string
  }>
  return (
    <Box sx={{ p: { xs: 2, sm: 4 }, maxWidth: 760, mx: 'auto' }}>
      <Box sx={{ mb: 2 }}>
        <Logo height={40} variant="full" />
      </Box>
      <Paper sx={{ p: { xs: 2, sm: 4 } }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {t(`legal.${doc}.title`)}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          {t('legal.version', { version: info.data?.termsVersion ?? '' })}
        </Typography>
        <Alert severity="warning" sx={{ my: 2 }}>
          {t('legal.draft')}
        </Alert>
        {sections.map((s) => (
          <Box key={s.title} component="section" sx={{ mt: 3 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              {s.title}
            </Typography>
            <Typography sx={{ whiteSpace: 'pre-line' }}>{s.text}</Typography>
          </Box>
        ))}
      </Paper>
    </Box>
  )
}
