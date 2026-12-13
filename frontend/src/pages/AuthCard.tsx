import { Box, Paper, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Logo } from '../components/Logo'
import { VersionInfo } from '../components/VersionInfo'

/** Centered card used by the login and password recovery pages. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  const { t } = useTranslation()
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        p: 2,
      }}
    >
      <Box component="h1" sx={{ m: 0 }}>
        <Logo height={84} variant="full" />
      </Box>
      <Typography variant="body2" color="text.secondary">
        {t('app.subtitle')}
      </Typography>
      <Paper sx={{ p: 3, width: '100%', maxWidth: 400 }} elevation={2}>
        <Typography variant="h6" gutterBottom>
          {title}
        </Typography>
        {children}
      </Paper>
      <VersionInfo />
    </Box>
  )
}
