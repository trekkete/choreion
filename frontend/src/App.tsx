import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchSystemInfo } from './api/system'

type BackendStatus = { state: 'checking' } | { state: 'ok'; version: string } | { state: 'error' }

function App() {
  const { t } = useTranslation()
  const [backend, setBackend] = useState<BackendStatus>({ state: 'checking' })

  useEffect(() => {
    const controller = new AbortController()
    fetchSystemInfo(controller.signal)
      .then((info) => setBackend({ state: 'ok', version: info.version }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error)
          setBackend({ state: 'error' })
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <main className="splash">
      <h1>{t('app.title')}</h1>
      <p>{t('app.subtitle')}</p>
      <footer>
        <span>{t('app.frontendVersion', { version: __APP_VERSION__ })}</span>
        <span>
          {backend.state === 'checking' && t('app.backendChecking')}
          {backend.state === 'ok' && t('app.backendVersion', { version: backend.version })}
          {backend.state === 'error' && t('app.backendUnreachable')}
        </span>
      </footer>
    </main>
  )
}

export default App
