import { Capacitor } from '@capacitor/core';

/**
 * Resolves relative `/api/...` paths so they work both on the web
 * (same-origin) and inside bundled Capacitor Android/iOS shells
 * pointing at your deployed Cloud Run backend via VITE_API_BASE_URL.
 */
export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const configuredBase = (
    import.meta.env.VITE_API_BASE_URL as string | undefined
  )?.trim();

  if (configuredBase) {
    return `${configuredBase.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  }

  if (Capacitor.isNativePlatform()) {
    console.warn(
      'DukaVault native build: set VITE_API_BASE_URL to your deployed backend URL to enable Cloud SQL sync.'
    );
  }

  return path;
}

/** Resolves the public web origin used for shareable merchant catalog links. */
export function resolvePublicWebUrl(): string | null {
  const configured = (import.meta.env.VITE_PUBLIC_WEB_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (!Capacitor.isNativePlatform()) return window.location.origin;

  const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  return apiBase ? apiBase.replace(/\/+$/, '') : null;
}
