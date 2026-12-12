import { useState } from 'react'
import { RouterProvider } from 'react-router'
import { Providers } from './app/Providers'
import { createAppRouter } from './app/router'

function App() {
  const [router] = useState(createAppRouter)
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  )
}

export default App
