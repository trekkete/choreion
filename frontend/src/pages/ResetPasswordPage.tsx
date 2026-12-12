import { Alert, Box, Button, Link, TextField } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useSearchParams } from 'react-router'
import { authApi } from '../api/endpoints'
import { errorMessage } from '../app/errors'
import { AuthCard } from './AuthCard'

export const MIN_PASSWORD_LENGTH = 8

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const token = params.get('token')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const tooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH
  const differ = confirm.length > 0 && confirm !== password

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!token) return
    setBusy(true)
    setError(null)
    try {
      await authApi.confirmReset(token, password)
      setDone(true)
    } catch (e) {
      setError(errorMessage(t, e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title={t('auth.resetTitle')}>
      {!token && <Alert severity="error">{t('auth.resetMissingToken')}</Alert>}
      {token && done && <Alert severity="success">{t('auth.resetDone')}</Alert>}
      {token && !done && (
        <Box component="form" onSubmit={submit} noValidate>
          {error && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {error}
            </Alert>
          )}
          <TextField
            label={t('auth.newPassword')}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={tooShort}
            helperText={tooShort ? t('auth.passwordTooShort') : ' '}
            required
          />
          <TextField
            label={t('auth.confirmPassword')}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={differ}
            helperText={differ ? t('auth.passwordsDiffer') : ' '}
            required
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{ mt: 1 }}
            disabled={busy || password.length < MIN_PASSWORD_LENGTH || password !== confirm}
          >
            {t('common.save')}
          </Button>
        </Box>
      )}
      <Box sx={{ mt: 2, textAlign: 'center' }}>
        <Link component={RouterLink} to="/login" variant="body2">
          {t('auth.backToLogin')}
        </Link>
      </Box>
    </AuthCard>
  )
}
