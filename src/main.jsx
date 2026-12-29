import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ResumePage from './components/ResumePage.jsx'
import { ThemeProvider } from './components/ThemeProvider'

const isResumePage =
  typeof window !== "undefined" &&
  /^\/resume\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isResumePage ? (
      <ThemeProvider>
        <ResumePage />
      </ThemeProvider>
    ) : (
      <App />
    )}
  </StrictMode>,
)
