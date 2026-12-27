import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { initNativeShell } from './lib/nativeInit';
import './index.css';

if (Capacitor.isNativePlatform()) {
  void initNativeShell();
} else {
  // Register service worker on web only; native builds bundle assets locally
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
