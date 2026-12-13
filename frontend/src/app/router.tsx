import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AdminLicensesPage } from '../pages/admin/AdminLicensesPage'
import { AdminSmtpPage } from '../pages/admin/AdminSmtpPage'
import { AdminUsersPage } from '../pages/admin/AdminUsersPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { LoginPage } from '../pages/LoginPage'
import { ProfilePage } from '../pages/ProfilePage'
import { ProjectPage } from '../pages/project/ProjectPage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { AppLayout } from './AppLayout'
import { RequireAdmin, RequireAuth } from './guards'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    // Public user guide (#40), loaded on demand.
    path: '/guida/:topic?',
    lazy: async () => ({ Component: (await import('../help/GuidePage')).GuidePage }),
  },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <ProjectsPage /> },
      { path: 'projects/:projectId', element: <ProjectPage /> },
      { path: 'profile', element: <ProfilePage /> },
      {
        path: 'admin/users',
        element: (
          <RequireAdmin>
            <AdminUsersPage />
          </RequireAdmin>
        ),
      },
      {
        path: 'admin/licenses',
        element: (
          <RequireAdmin>
            <AdminLicensesPage />
          </RequireAdmin>
        ),
      },
      {
        path: 'admin/smtp',
        element: (
          <RequireAdmin>
            <AdminSmtpPage />
          </RequireAdmin>
        ),
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
