import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../api/client'
import { adminApi } from '../../api/endpoints'
import type { SmtpSecurity, SmtpSettings } from '../../api/types'
import { errorMessage } from '../../app/errors'
import { useApiMutation } from '../../app/hooks'
import { CenteredSpinner } from '../../components/CenteredSpinner'
import { HelpLink } from '../../help/HelpLink'

const SECURITY: SmtpSecurity[] = ['STARTTLS', 'SSL', 'NONE']

export function AdminSmtpPage() {
  const settings = useQuery({
    queryKey: ['smtp'],
    queryFn: async () => {
      try {
        return await adminApi.smtp()
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      }
    },
  })
  if (settings.isPending) return <CenteredSpinner />
  // Remount the form when fresh settings arrive so its fields start from them.
  return <SmtpForm key={settings.dataUpdatedAt} initial={settings.data ?? null} />
}

function SmtpForm({ initial }: { initial: SmtpSettings | null }) {
  const { t } = useTranslation()
  const [host, setHost] = useState(initial?.host ?? '')
  const [port, setPort] = useState(initial?.port ?? 587)
  const [username, setUsername] = useState(initial?.username ?? '')
  const [password, setPassword] = useState('')
  const [clearPassword, setClearPassword] = useState(false)
  const [security, setSecurity] = useState<SmtpSecurity>(initial?.security ?? 'STARTTLS')
  const [fromAddress, setFromAddress] = useState(initial?.fromAddress ?? '')
  const [testTo, setTestTo] = useState('')
  const save = useApiMutation(
    () =>
      adminApi.saveSmtp({
        host,
        port,
        username: username || null,
        password: clearPassword ? '' : password || undefined,
        security,
        fromAddress,
      }),
    {
      invalidate: [['smtp']],
      success: t('admin.smtp.saved'),
      onSuccess: () => {
        setPassword('')
        setClearPassword(false)
      },
    },
  )
  // The reason of a failed test stays on the page, with its hint (#71).
  const test = useApiMutation(() => adminApi.testSmtp(testTo), {
    success: t('admin.smtp.testSent'),
    inlineError: true,
  })

  return (
    <Box sx={{ p: 3, maxWidth: 640, width: '100%', mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
        <Typography variant="h5">{t('admin.smtp.title')}</Typography>
        <HelpLink topic="admin" />
      </Box>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        {t('admin.smtp.hint')}
      </Typography>
      {initial === null && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {t('admin.smtp.notConfigured')}
        </Alert>
      )}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            label={t('admin.smtp.host')}
            value={host}
            onChange={(e) => setHost(e.target.value)}
          />
          <TextField
            label={t('admin.smtp.port')}
            type="number"
            value={port}
            onChange={(e) => setPort(Number(e.target.value))}
            sx={{ maxWidth: 120 }}
          />
        </Box>
        <TextField
          select
          label={t('admin.smtp.security')}
          value={security}
          onChange={(e) => setSecurity(e.target.value as SmtpSecurity)}
        >
          {SECURITY.map((s) => (
            <MenuItem key={s} value={s}>
              {t(`admin.smtp.securityOptions.${s}`)}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={t('admin.smtp.username')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <TextField
          label={t('admin.smtp.password')}
          type="password"
          autoComplete="new-password"
          value={password}
          disabled={clearPassword}
          onChange={(e) => setPassword(e.target.value)}
          helperText={initial?.hasPassword ? t('admin.smtp.passwordKept') : ' '}
        />
        {initial?.hasPassword && (
          <FormControlLabel
            control={
              <Checkbox
                checked={clearPassword}
                onChange={(e) => setClearPassword(e.target.checked)}
              />
            }
            label={t('admin.smtp.clearPassword')}
          />
        )}
        <TextField
          label={t('admin.smtp.fromAddress')}
          type="email"
          value={fromAddress}
          onChange={(e) => setFromAddress(e.target.value)}
        />
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          disabled={!host || !fromAddress || save.isPending}
          onClick={() => save.mutate(undefined)}
        >
          {t('common.save')}
        </Button>
        {initial && (
          <>
            <Divider sx={{ my: 3 }} />
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                label={t('admin.smtp.testTo')}
                type="email"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
              />
              <Button
                variant="outlined"
                disabled={!testTo.includes('@') || test.isPending}
                onClick={() => test.mutate(undefined)}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {t('admin.smtp.sendTest')}
              </Button>
            </Box>
            {test.isError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {errorMessage(t, test.error)}
              </Alert>
            )}
          </>
        )}
      </Paper>
    </Box>
  )
}
