import { useEffect, useRef, useState } from 'react'
import { projectApi } from '../../api/endpoints'

export const HEARTBEAT_MS = 30_000

export type LockState = 'idle' | 'acquiring' | 'editing'

/**
 * Holds the project's edit lock while `active` (D24/D39): acquires it, sends heartbeats, and
 * releases it when deactivated, on unmount and when the page is closed. `onFailure` is called if
 * the lock cannot be acquired or is lost.
 */
export function useEditLock(
  projectId: string,
  active: boolean,
  onFailure: (error: unknown) => void,
): LockState {
  /** Project whose lock is currently held by this hook. */
  const [heldFor, setHeldFor] = useState<string | null>(null)
  const failure = useRef(onFailure)
  useEffect(() => {
    failure.current = onFailure
  })

  useEffect(() => {
    if (!active) return
    let cancelled = false

    const fail = (error: unknown) => {
      if (cancelled) return
      cancelled = true
      window.clearInterval(timer)
      setHeldFor(null)
      failure.current(error)
    }
    projectApi
      .acquireLock(projectId)
      .then(() => {
        if (!cancelled) setHeldFor(projectId)
      })
      .catch(fail)
    const timer = window.setInterval(() => {
      projectApi.acquireLock(projectId).catch(fail)
    }, HEARTBEAT_MS)
    const onPageHide = () => {
      void projectApi.releaseLock(projectId, { keepalive: true }).catch(() => undefined)
    }
    window.addEventListener('pagehide', onPageHide)

    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pagehide', onPageHide)
      if (!cancelled) {
        cancelled = true
        void projectApi.releaseLock(projectId).catch(() => undefined)
      }
      setHeldFor(null)
    }
  }, [projectId, active])

  if (!active) return 'idle'
  return heldFor === projectId ? 'editing' : 'acquiring'
}
