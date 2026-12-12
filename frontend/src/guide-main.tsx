// Standalone user guide (#40, D75): the same pages as /guida in the app, built as a static site
// (`npm run build:guide` → dist-guide/) that can be published on its own domain. Hash routes, so
// that it works on any static host without rewrites.
import { CssBaseline, ThemeProvider } from '@mui/material'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createHashRouter, Navigate, RouterProvider } from 'react-router'
import { theme } from './app/theme'
import { GuidePage } from './help/GuidePage'
import { DEFAULT_TOPIC, topicPath } from './help/topics'
import './i18n'
import './index.css'

/** Link to the application, if configured at build time (VITE_APP_URL). */
const appUrl = import.meta.env.VITE_APP_URL || null

const router = createHashRouter([
  { path: '/guida/:topic?', element: <GuidePage appUrl={appUrl} /> },
  { path: '*', element: <Navigate to={topicPath(DEFAULT_TOPIC)} replace /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>,
)
