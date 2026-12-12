import { CssBaseline, ThemeProvider } from '@mui/material'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/authStore'
import { Notifier } from '../components/notify'
import { createQueryClient } from './queryClient'
import { theme } from './theme'

export function Providers({
  children,
  queryClient,
}: {
  children: React.ReactNode
  queryClient?: QueryClient
}) {
  const [client] = useState(() => queryClient ?? createQueryClient())
  const init = useAuth((s) => s.init)
  useEffect(() => {
    void init()
  }, [init])
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
        <Notifier />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
