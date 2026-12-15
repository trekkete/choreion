import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Link,
  TextField,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link as RouterLink, Navigate, useLocation } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage } from '../app/errors'
import { useSystemInfo } from '../app/useSystemInfo'
import { useAuth } from '../auth/authStore'
import { CenteredSpinner } from '../components/CenteredSpinner'
import { AuthCard } from './AuthCard'
import { MIN_PASSWORD_LENGTH } from './ResetPasswordPage'

/**
 * Public registration (#94): name, email, password, terms and minimum age. The account works once
 * the address is confirmed with the link sent by email. Coming from an invitation, the link brings
 * back to it.
 */
export function RegisterPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const status = useAuth((s) => s.status)
  const info = useSystemInfo()
  const from = (location.state as { from?: string } | null)?.from ?? null
  const next = from?.startsWith('/invite/') ? from : null
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [terms, setTerms] = useState(false)
  const [age, setAge] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  if (status === 'authenticated') return <Navigate to={from ?? '/'} replace />
  if (info.isPending) return <CenteredSpinner />
  if (!info.data?.registrationEnabled) {
    return (
      <AuthCard title={t('register.title')}>
        <Alert severity="info">{t('register.closed')}</Alert>
        <Button component={RouterLink} to="/login" sx={{ mt: 2 }}>
          {t('register.toLogin')}
        </Button>
      </AuthCard>
    )
  }

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH
  const mismatch = confirm.length > 0 && confirm !== password
  const valid =
    fullName.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    password.length >= MIN_PASSWORD_LENGTH &&
    confirm === password &&
    terms &&
    age

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!valid) return
    setBusy(true)
    setError(null)
    try {
      await authApi.register({
        email: email.trim(),
        fullName: fullName.trim(),
        password,
        acceptTerms: terms,
        ageConfirmed: age,
        termsVersion: info.data?.termsVersion ?? '',
        next,
      })
      setSent(true)
    } catch (e) {
      setError(errorMessage(t, e))
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <AuthCard title={t('register.checkEmailTitle')}>
        <Typography gutterBottom>{t('register.checkEmail', { email: email.trim() })}</Typography>
        <Typography variant="body2" color="text.secondary">
          {t('register.checkEmailHint')}
        </Typography>
        <Button component={RouterLink} to="/login" state={{ from }} sx={{ mt: 2 }}>
          {t('register.toLogin')}
        </Button>
      </AuthCard>
    )
  }

  const legal = (path: string) => (
    <Link component={RouterLink} to={path} target="_blank" rel="noopener" />
  )

  return (
    <AuthCard title={t('register.title')}>
      <Box component="form" onSubmit={submit} noValidate>
        {error && (
          <Alert severity="error" sx={{ mb: 1 }}>
            {error}
          </Alert>
        )}
        <TextField
          label={t('register.fullName')}
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
          autoFocus
        />
        <TextField
          label={t('common.email')}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextField
          label={t('common.password')}
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={tooShort}
          helperText={t('auth.passwordTooShort')}
          required
        />
        <TextField
          label={t('auth.confirmPassword')}
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch}
          helperText={mismatch ? t('auth.passwordsDiffer') : ' '}
          required
        />
        <FormControlLabel
          control={<Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} />}
          label={
            <Typography variant="body2">
              <Trans
                i18nKey="register.acceptTerms"
                components={{ terms: legal('/terms'), privacy: legal('/privacy') }}
              />
            </Typography>
          }
        />
        <FormControlLabel
          control={<Checkbox checked={age} onChange={(e) => setAge(e.target.checked)} />}
          label={<Typography variant="body2">{t('register.ageConfirmed')}</Typography>}
        />
        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 2 }}
          disabled={busy || !valid}
        >
          {t('register.submit')}
        </Button>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Link component={RouterLink} to="/login" state={{ from }} variant="body2">
            {t('register.haveAccount')}
          </Link>
        </Box>
      </Box>
    </AuthCard>
  )
}
