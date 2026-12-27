import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#0F172A' });
    }
  } catch {
    // Ignore on platforms/devices that disallow dynamic status bar updates
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if splash screen is already dismissed
  }
}
