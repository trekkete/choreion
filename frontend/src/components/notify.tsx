import { Alert, Snackbar } from '@mui/material'
import { useNotify } from './notifyStore'

/** Global snackbar for short feedback messages (see notifyStore). */
export function Notifier() {
  const { message, severity, key, hide } = useNotify()
  return (
    <Snackbar
      key={key}
      open={message !== null}
      autoHideDuration={severity === 'error' ? 6000 : 3000}
      onClose={(_, reason) => reason !== 'clickaway' && hide()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity={severity} variant="filled" onClose={hide} sx={{ width: '100%' }}>
        {message}
      </Alert>
    </Snackbar>
  )
}
