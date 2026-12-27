import type { MouseEvent } from 'react';
import { AppLauncher } from '@capacitor/app-launcher';
import { Capacitor } from '@capacitor/core';

/**
 * Click handler for links that must leave the app (WhatsApp). On the web the
 * anchor behaves normally; in the native shell the OS opens the URL.
 */
export function openExternalLink(event: MouseEvent<HTMLAnchorElement>): void {
  if (!Capacitor.isNativePlatform()) return;
  event.preventDefault();
  const url = event.currentTarget.href;
  void AppLauncher.openUrl({ url }).catch(() => window.open(url, '_blank'));
}

/** Public web address of the catalog, or null if a native build has none configured. */
export function publicShopUrl(): string | null {
  const base = Capacitor.isNativePlatform()
    ? (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
    : window.location.origin;
  return base ? `${base.replace(/\/+$/, '')}/shop` : null;
}
