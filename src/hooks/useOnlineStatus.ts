import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Network } from '@capacitor/network';

export function useOnlineStatus(simulateOffline = false) {
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let removeNativeListener: (() => void) | undefined;

    if (Capacitor.isNativePlatform()) {
      Network.getStatus()
        .then((status) => setBrowserOnline(status.connected))
        .catch(() => {
          // Keep navigator.onLine fallback
        });

      Network.addListener('networkStatusChange', (status) => {
        setBrowserOnline(status.connected);
      })
        .then((handle) => {
          removeNativeListener = () => {
            void handle.remove();
          };
        })
        .catch(() => {
          // Ignore listener registration errors
        });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      removeNativeListener?.();
    };
  }, []);

  return {
    browserOnline,
    isOnline: browserOnline && !simulateOffline,
  };
}
