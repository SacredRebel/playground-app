import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { SafetyNet, BareCrashScreen } from './components/kit/SafetyNet'
import { reloadOnceForNewRelease } from './lib/release-reload'
import './index.css'

// Vite reports a page file that failed to load (an older release's file): reload once instead of crashing.
window.addEventListener('vite:preloadError', e => { if (reloadOnceForNewRelease()) e.preventDefault(); });
// A good start clears the guard, so the next release can reload again.
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('pg-release-reload'), 10000));

// The outer safety net catches a crash before the router and theme exist; pages have their own inside App.
createRoot(document.getElementById("root")!).render(<SafetyNet fallback={() => <BareCrashScreen />}><App /></SafetyNet>);
