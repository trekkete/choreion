import { useMediaQuery, useTheme } from '@mui/material'
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { ApiError, PROJECT_UNAVAILABLE } from '../api/client'
import { notify } from '../components/notifyStore'
import { errorMessage } from './errors'

/** Desktop-sized viewport: the only place where editing is offered. */
export function useIsDesktop(): boolean {
  const theme = useTheme()
  return useMediaQuery(theme.breakpoints.up('md'))
}

/**
 * Mutation that shows errors in the snackbar, optionally a success message, and invalidates the
 * given queries on success.
 */
export function useApiMutation<TVariables, TResult = unknown>(
  fn: (variables: TVariables) => Promise<TResult>,
  options: {
    invalidate?: QueryKey[]
    success?: string
    onSuccess?: (result: TResult) => void
    /** The page shows the error itself (e.g. next to the button), so no snackbar. */
    inlineError?: boolean
  } = {},
) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await Promise.all(
        (options.invalidate ?? []).map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      )
      if (options.success) notify(options.success)
      options.onSuccess?.(result)
    },
    onError: (error) => {
      // A project no longer accessible is handled by its page (message and back to the list).
      if (error instanceof ApiError && error.code === PROJECT_UNAVAILABLE) return
      if (!options.inlineError) notify(errorMessage(t, error), 'error')
    },
  })
}
