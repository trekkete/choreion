// Build of the standalone user guide (#40, D75): `npm run build:guide` → dist-guide/.
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: 'guide',
  base: './',
  publicDir: '../public',
  plugins: [react()],
  build: {
    outDir: '../dist-guide',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'mui', test: /node_modules[\\/](@mui|@emotion)/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
})
