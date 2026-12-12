import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Apply the stored theme before React renders so login and app pages agree.
const storedTheme = localStorage.getItem('briefready_theme')
if (storedTheme) {
  document.documentElement.setAttribute('data-theme', storedTheme)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
