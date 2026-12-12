import { Navigate, useLocation } from 'react-router'
import { isAdmin, useAuth } from '../auth/authStore'
import { CenteredSpinner } from '../components/CenteredSpinner'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const status = useAuth((s) => s.status)
  const location = useLocation()
  if (status === 'unknown') return <CenteredSpinner />
  if (status === 'anonymous')
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const user = useAuth((s) => s.user)
  if (!isAdmin(user)) return <Navigate to="/" replace />
  return <>{children}</>
}
