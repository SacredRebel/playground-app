import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById("root")!).render(<App />);

if(import.meta.env.PROD&&'serviceWorker' in navigator&&window.top===window.self&&!location.pathname.startsWith('/embed/')){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{/* install support optional */}));}
