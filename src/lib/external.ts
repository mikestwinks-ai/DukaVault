import type { MouseEvent } from 'react';
import { AppLauncher } from '@capacitor/app-launcher';
import { Capacitor } from '@capacitor/core';
import { resolvePublicWebUrl } from './apiBase';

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
export function publicShopUrl(merchantId: string): string | null {
  if (!merchantId.trim()) return null;
  const base = resolvePublicWebUrl();
  return base ? `${base}/shop/${encodeURIComponent(merchantId)}` : null;
}
