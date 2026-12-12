import { Box, Paper, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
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
      <Typography variant="h4" color="primary" sx={{ fontWeight: 500 }}>
        {t('app.title')}
      </Typography>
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
