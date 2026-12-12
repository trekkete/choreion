import { Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { systemApi } from '../api/endpoints'

/** Frontend and backend versions, e.g. for the login page and the navigation drawer. */
export function VersionInfo() {
  const { t } = useTranslation()
  const backend = useQuery({
    queryKey: ['system-info'],
    queryFn: ({ signal }) => systemApi.info(signal),
  })
  return (
    <Typography
      variant="caption"
      color="text.secondary"
      component="div"
      sx={{ display: 'flex', gap: 2 }}
    >
      <span>{t('app.frontendVersion', { version: __APP_VERSION__ })}</span>
      <span>
        {backend.isPending && t('app.backendChecking')}
        {backend.isSuccess && t('app.backendVersion', { version: backend.data.version })}
        {backend.isError && t('app.backendUnreachable')}
      </span>
    </Typography>
  )
}
