import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { SafetyNet, BareCrashScreen } from './components/kit/SafetyNet'
import './index.css'

// The outer safety net catches a crash before the router and theme exist; pages have their own inside App.
createRoot(document.getElementById("root")!).render(<SafetyNet fallback={() => <BareCrashScreen />}><App /></SafetyNet>);
