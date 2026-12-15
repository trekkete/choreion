import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { AdminLicensesPage } from '../pages/admin/AdminLicensesPage'
import { AdminProjectsPage } from '../pages/admin/AdminProjectsPage'
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage'
import { AdminSmtpPage } from '../pages/admin/AdminSmtpPage'
import { AdminUsersPage } from '../pages/admin/AdminUsersPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { InvitePage } from '../pages/InvitePage'
import { LegalPage } from '../pages/LegalPage'
import { LoginPage } from '../pages/LoginPage'
import { ProfilePage } from '../pages/ProfilePage'
import { ProjectPage } from '../pages/project/ProjectPage'
import { ProjectsPage } from '../pages/ProjectsPage'
import { RegisterPage } from '../pages/RegisterPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { VerifyEmailPage } from '../pages/VerifyEmailPage'
import { AppLayout } from './AppLayout'
import { RequireAdmin, RequireAuth } from './guards'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/invite/:code', element: <InvitePage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/terms', element: <LegalPage doc="terms" /> },
  { path: '/privacy', element: <LegalPage doc="privacy" /> },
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
        path: 'admin/projects',
        element: (
          <RequireAdmin>
            <AdminProjectsPage />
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
        path: 'admin/settings',
        element: (
          <RequireAdmin>
            <AdminSettingsPage />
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
