import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { CreditAccount, Product } from '../types/store';
import { getCreditBalance } from '../utils/format';

const CREDIT_ID_BASE = 1_000_000_000;
const STOCK_ID_BASE = 100_000_000;

function notificationId(prefix: number, key: string): number {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return prefix + (hash % 90_000_000);
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }
  return permission.display === 'granted';
}

export async function notifyLowStock(product: Product): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const notification: LocalNotificationSchema = {
    id: notificationId(STOCK_ID_BASE, product.id),
    title: 'Low stock alert',
    body: `${product.name} has ${product.stock} left (alert at ${product.lowStockThreshold}).`,
  };
  await LocalNotifications.schedule({ notifications: [notification] });
}

export async function reconcileCreditDueNotifications(
  credits: CreditAccount[],
  enabled: boolean
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const pending = await LocalNotifications.getPending();
  const activeCredits = credits.filter((credit) => getCreditBalance(credit) > 0);
  const activeIds = new Set(activeCredits.map((credit) => notificationId(CREDIT_ID_BASE, credit.id)));
  if (!enabled) {
    const scheduled = pending.notifications.filter((notification) => notification.id >= CREDIT_ID_BASE);
    if (scheduled.length) {
      await LocalNotifications.cancel({ notifications: scheduled.map(({ id }) => ({ id })) });
    }
    return;
  }
  const stale = pending.notifications.filter(
    (notification) => notification.id >= CREDIT_ID_BASE && !activeIds.has(notification.id)
  );
  if (stale.length) {
    await LocalNotifications.cancel({ notifications: stale.map(({ id }) => ({ id })) });
  }

  const pendingIds = new Set(pending.notifications.map(({ id }) => id));
  const delivered = await LocalNotifications.getDeliveredNotifications();
  const deliveredIds = new Set(delivered.notifications.map(({ id }) => id));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dueNotifications: LocalNotificationSchema[] = [];

  for (const credit of activeCredits) {
    const id = notificationId(CREDIT_ID_BASE, credit.id);
    if (pendingIds.has(id) || deliveredIds.has(id)) continue;
    const [year, month, day] = credit.dueDate.split('-').map(Number);
    const dueAt = new Date(year, month - 1, day, 9, 0, 0);
    if (Number.isNaN(dueAt.getTime())) continue;
    const overdue = dueAt < today;
    if (overdue && localStorage.getItem(`dukavault:credit-notified:${credit.id}`)) continue;
    dueNotifications.push({
      id,
      title: overdue ? 'Overdue customer credit' : 'Customer credit due',
      body: `${credit.customerName} · UGX ${getCreditBalance(credit).toLocaleString('en-UG')}`,
      schedule: { at: dueAt > now ? dueAt : new Date(now.getTime() + 2_000) },
    });
  }
  if (dueNotifications.length) {
    await LocalNotifications.schedule({ notifications: dueNotifications });
    for (const credit of activeCredits) {
      const id = notificationId(CREDIT_ID_BASE, credit.id);
      if (dueNotifications.some((notification) => notification.id === id)) {
        const [year, month, day] = credit.dueDate.split('-').map(Number);
        const dueAt = new Date(year, month - 1, day, 9, 0, 0);
        if (dueAt < today) localStorage.setItem(`dukavault:credit-notified:${credit.id}`, '1');
      }
    }
  }
}
