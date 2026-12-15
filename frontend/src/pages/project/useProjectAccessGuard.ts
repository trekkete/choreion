import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { PROJECT_UNAVAILABLE_EVENT } from '../../api/client'
import { notify } from '../../components/notifyStore'

/** How often an open project checks that the user still has access to it. */
export const ACCESS_CHECK_MS = 15_000

/**
 * When the open project is no longer available to the user (admin access revoked, removed from the
 * project, project blocked or deleted), any request about it says so: show why and go back to the
 * project list, instead of a generic "not found" on the next action.
 */
export function useProjectAccessGuard(projectId: string) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  useEffect(() => {
    let handled = false
    const onUnavailable = (event: Event) => {
      if (handled || (event as CustomEvent<string>).detail !== projectId) return
      handled = true
      notify(t('project.accessLost'), 'warning')
      queryClient.removeQueries({ queryKey: ['project', projectId] })
      queryClient.removeQueries({ queryKey: ['document', projectId] })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate('/', { replace: true })
    }
    window.addEventListener(PROJECT_UNAVAILABLE_EVENT, onUnavailable)
    return () => window.removeEventListener(PROJECT_UNAVAILABLE_EVENT, onUnavailable)
  }, [projectId, navigate, queryClient, t])
}
