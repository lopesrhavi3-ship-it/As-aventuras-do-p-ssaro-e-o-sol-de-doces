import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {initPWAInstallCapture} from './hooks/usePWAInstall';
import './index.css';

if (typeof window !== 'undefined') {
  initPWAInstallCapture();
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
