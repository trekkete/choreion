import { Alert, Box, Button, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useNavigate, useParams } from 'react-router'
import { invitationApi } from '../api/endpoints'
import { errorMessage } from '../app/errors'
import { useApiMutation } from '../app/hooks'
import { useSystemInfo } from '../app/useSystemInfo'
import { useAuth } from '../auth/authStore'
import { CenteredSpinner } from '../components/CenteredSpinner'
import { AuthCard } from './AuthCard'

/**
 * An invitation link (#93): what it is about, then sign in and accept. Works without an account
 * (the preview is public); accepting needs one.
 */
export function InvitePage() {
  const { code = '' } = useParams()
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { status, user } = useAuth()
  const info = useSystemInfo()
  const preview = useQuery({
    queryKey: ['invitation', code],
    queryFn: () => invitationApi.preview(code),
    retry: false,
  })
  const accept = useApiMutation(() => invitationApi.accept(code), {
    invalidate: [['projects']],
    onSuccess: ({ projectId }) => navigate(`/projects/${projectId}`, { replace: true }),
    inlineError: true,
  })

  if (preview.isPending || status === 'unknown') return <CenteredSpinner />
  if (preview.isError) {
    return (
      <AuthCard title={t('invite.title')}>
        <Alert severity="error">{t('invite.notFound')}</Alert>
        <Button component={RouterLink} to="/" sx={{ mt: 2 }}>
          {t('invite.toApp')}
        </Button>
      </AuthCard>
    )
  }

  const p = preview.data
  const what =
    p.role === 'EDITOR'
      ? t('invite.asEditor', { project: p.projectName, owner: p.ownerName })
      : t('invite.asAthlete', {
          project: p.projectName,
          owner: p.ownerName,
          athlete: p.athleteName ?? '?',
        })

  return (
    <AuthCard title={t('invite.title')}>
      <Typography gutterBottom>{what}</Typography>
      {p.state !== 'VALID' ? (
        <Alert severity="warning" sx={{ my: 2 }}>
          {t(`invite.states.${p.state}`)}
        </Alert>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {t('invite.expires', { date: new Date(p.expiresAt).toLocaleDateString(i18n.language) })}
          </Typography>
          {accept.isError && (
            <Alert severity="error" sx={{ my: 2 }}>
              {errorMessage(t, accept.error)}
            </Alert>
          )}
          {status === 'authenticated' ? (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" gutterBottom>
                {t('invite.signedInAs', { name: user?.fullName, email: user?.email })}
              </Typography>
              <Button
                variant="contained"
                fullWidth
                disabled={accept.isPending}
                onClick={() => accept.mutate(undefined)}
              >
                {t('invite.accept')}
              </Button>
            </Box>
          ) : (
            <Box sx={{ mt: 2 }}>
              <Button
                variant="contained"
                fullWidth
                component={RouterLink}
                to="/login"
                state={{ from: `/invite/${code}` }}
              >
                {t('invite.signIn')}
              </Button>
              {info.data?.registrationEnabled ? (
                <Button
                  fullWidth
                  component={RouterLink}
                  to="/register"
                  state={{ from: `/invite/${code}` }}
                  sx={{ mt: 1 }}
                >
                  {t('invite.register')}
                </Button>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  {t('invite.noAccount')}
                </Typography>
              )}
            </Box>
          )}
        </>
      )}
    </AuthCard>
  )
}
