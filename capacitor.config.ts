import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Live reload only: accepts CAP_SERVER_URL when it points at a dev machine's
 * IPv4 address. Unset, empty, localhost or anything else means the app loads
 * the bundled files in `dist/`, which is what release builds must do.
 */
function devServerUrl(value: string | undefined): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  try {
    const { protocol, hostname } = new URL(raw);
    const octets = hostname.split('.');
    const isIPv4 = octets.length === 4 && octets.every((o) => /^\d{1,3}$/.test(o) && Number(o) <= 255);
    if (/^https?:$/.test(protocol) && isIPv4 && octets[0] !== '127' && hostname !== '0.0.0.0') {
      return raw;
    }
  } catch {
    // Not a URL; fall through to the warning.
  }
  console.warn(`Ignoring CAP_SERVER_URL="${raw}": use a dev IP such as http://192.168.1.20:3000`);
  return undefined;
}

const url = devServerUrl(process.env.CAP_SERVER_URL);

const config: CapacitorConfig = {
  appId: 'com.dukavault.app',
  appName: 'DukaVault',
  webDir: 'dist',
  backgroundColor: '#0F172A',
  server: {
    androidScheme: 'https',
    iosScheme: 'capacitor',
    ...(url ? { url, cleartext: url.startsWith('http://') } : {}),
  },
  android: {
    backgroundColor: '#0F172A',
    allowMixedContent: false,
  },
  ios: {
    backgroundColor: '#0F172A',
    // CSS handles safe areas; 'automatic' would inset the content a second time.
    contentInset: 'never',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      backgroundColor: '#0F172A',
      style: 'DARK',
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: '#0F172A',
      androidSplashResourceName: 'splash',
      showSpinner: false,
      splashFullScreen: false,
      splashImmersive: false,
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      ...(process.env.VITE_GOOGLE_CLIENT_ID
        ? { clientId: process.env.VITE_GOOGLE_CLIENT_ID }
        : {}),
      ...(process.env.GOOGLE_SERVER_CLIENT_ID
        ? { serverClientId: process.env.GOOGLE_SERVER_CLIENT_ID }
        : {}),
    },
  },
};

export default config;
