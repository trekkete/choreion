import { Alert, Button, CircularProgress, Typography } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage } from '../app/errors'
import { useAuth } from '../auth/authStore'
import { AuthCard } from './AuthCard'

/** The link of the confirmation email (#94): confirms the address, then sign in (back to an invitation). */
export function VerifyEmailPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const token = params.get('token')
  const nextParam = params.get('next')
  const next = nextParam?.startsWith('/invite/') ? nextParam : null
  const status = useAuth((s) => s.status)
  const [state, setState] = useState<'working' | 'done' | 'error'>(token ? 'working' : 'error')
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (!token) return
    authApi
      .verifyEmail(token)
      .then(() => setState('done'))
      .catch((e: unknown) => {
        setError(errorMessage(t, e))
        setState('error')
      })
  }, [token, t])

  return (
    <AuthCard title={t('verify.title')}>
      {state === 'working' && <CircularProgress />}
      {state === 'done' && (
        <>
          <Typography gutterBottom>{t('verify.done')}</Typography>
          <Button
            variant="contained"
            fullWidth
            component={RouterLink}
            to={status === 'authenticated' ? (next ?? '/') : '/login'}
            state={{ from: next ?? '/' }}
            sx={{ mt: 1 }}
          >
            {status === 'authenticated' ? t('verify.continue') : t('verify.signIn')}
          </Button>
        </>
      )}
      {state === 'error' && (
        <>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error ?? t('verify.invalid')}
          </Alert>
          <Typography variant="body2" color="text.secondary">
            {t('verify.invalidHint')}
          </Typography>
          <Button component={RouterLink} to="/login" sx={{ mt: 1 }}>
            {t('register.toLogin')}
          </Button>
        </>
      )}
    </AuthCard>
  )
}
