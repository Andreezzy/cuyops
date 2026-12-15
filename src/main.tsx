import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/tiny5/400.css'
import '@fontsource/tiny5/700.css'
import '@fontsource/vt323/400.css'
import App from './App.tsx'
import { startCloudSync } from './store/cloud.ts'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró #root')

// Campaña en la nube: al iniciar sesión se trae la guardada y se sube cada cambio.
startCloudSync()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
