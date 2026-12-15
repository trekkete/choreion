import { Alert, Box, Button, Link, TextField } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router'
import { authApi } from '../api/endpoints'
import { ApiError } from '../api/client'
import { errorMessage } from '../app/errors'
import { useSystemInfo } from '../app/useSystemInfo'
import { useAuth } from '../auth/authStore'
import { useGuide } from '../help/useGuide'
import { AuthCard } from './AuthCard'

export function LoginPage() {
  const { t } = useTranslation()
  const guide = useGuide()
  const navigate = useNavigate()
  const location = useLocation()
  const { status, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [unverified, setUnverified] = useState(false)
  const [resent, setResent] = useState(false)
  const info = useSystemInfo()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (status === 'authenticated') return <Navigate to={from} replace />

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setUnverified(false)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (e) {
      setError(errorMessage(t, e))
      setUnverified(e instanceof ApiError && e.code === 'email_not_verified')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title={t('auth.loginTitle')}>
      <Box component="form" onSubmit={submit} noValidate>
        {error && (
          <Alert
            severity="error"
            sx={{ mb: 1 }}
            action={
              unverified && !resent ? (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => {
                    const next = from.startsWith('/invite/') ? from : null
                    void authApi
                      .resendVerification(email.trim(), next)
                      .finally(() => setResent(true))
                  }}
                >
                  {t('auth.resendVerification')}
                </Button>
              ) : undefined
            }
          >
            {resent ? t('auth.verificationResent') : error}
          </Alert>
        )}
        <TextField
          label={t('common.email')}
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
        />
        <TextField
          label={t('common.password')}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 2 }}
          disabled={busy || !email || !password}
        >
          {t('auth.login')}
        </Button>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Link component={RouterLink} to="/forgot-password" variant="body2">
            {t('auth.forgotPassword')}
          </Link>
          {info.data?.registrationEnabled && (
            <>
              {' · '}
              <Link component={RouterLink} to="/register" state={{ from }} variant="body2">
                {t('auth.createAccount')}
              </Link>
            </>
          )}
          {guide && (
            <>
              {' · '}
              <Link href={guide()} target="_blank" rel="noopener" variant="body2">
                {t('nav.guide')}
              </Link>
            </>
          )}
        </Box>
      </Box>
    </AuthCard>
  )
}
