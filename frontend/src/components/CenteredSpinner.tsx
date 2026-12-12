import { Box, CircularProgress } from '@mui/material'

export function CenteredSpinner() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, p: 6 }}>
      <CircularProgress />
    </Box>
  )
}
