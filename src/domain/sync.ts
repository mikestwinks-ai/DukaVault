import type { CreditAccount, DukaVaultState, Product, Sale, ShopSettings } from '../types/store';

export interface CloudDataSnapshot {
  products: Product[];
  sales: Sale[];
  credits: CreditAccount[];
  settings: Pick<
    ShopSettings,
    'shopName' | 'ownerName' | 'whatsappNumber' | 'location' | 'tagline'
  > | null;
  serverSyncedAt: string;
}

const time = (iso: string) => new Date(iso).getTime();

export function mergeCloudWithLocal(
  cloud: CloudDataSnapshot,
  local: DukaVaultState
): DukaVaultState {
  const deleted = new Set(local.deletedProductIds ?? []);

  const products = new Map<string, Product>();
  for (const p of cloud.products) if (!deleted.has(p.id)) products.set(p.id, p);
  for (const p of local.products) {
    if (deleted.has(p.id)) continue;
    const existing = products.get(p.id);
    if (!existing || time(p.updatedAt) >= time(existing.updatedAt)) products.set(p.id, p);
  }

  const sales = new Map<string, Sale>();
  for (const s of cloud.sales) sales.set(s.id, { ...s, synced: true });
  for (const s of local.sales) if (!sales.has(s.id)) sales.set(s.id, s);

  const credits = new Map<string, CreditAccount>();
  for (const c of cloud.credits) credits.set(c.id, { ...c, synced: true });
  for (const c of local.credits) {
    const existing = credits.get(c.id);
    if (!existing || time(c.updatedAt) >= time(existing.updatedAt)) credits.set(c.id, c);
  }

  const settingsQueued = local.syncQueue.some((q) => q.type === 'SETTINGS_UPDATED');

  return {
    products: Array.from(products.values()),
    sales: Array.from(sales.values()).sort((a, b) => time(b.createdAt) - time(a.createdAt)),
    credits: Array.from(credits.values()),
    syncQueue: local.syncQueue,
    deletedProductIds: local.deletedProductIds ?? [],
    settings: {
      ...local.settings,
      ...(settingsQueued ? {} : cloud.settings),
      lastSyncedAt: cloud.serverSyncedAt,
    },
  };
}

/**
 * Applies the server's reply to a push. Anything changed while the request was
 * in flight (not in `sent`) stays local and stays queued.
 */
export function applyPushResult(
  current: DukaVaultState,
  sent: DukaVaultState,
  cloud: CloudDataSnapshot
): DukaVaultState {
  const sentQueue = new Set(sent.syncQueue.map((q) => q.id));
  const pending = current.syncQueue.filter((q) => !sentQueue.has(q.id));
  const sentDeleted = new Set(sent.deletedProductIds ?? []);
  const stillDeleted = (current.deletedProductIds ?? []).filter((id) => !sentDeleted.has(id));

  // Records that are new or modified since the push was sent.
  const unsent = <T extends { id: string }>(now: T[], before: T[]) => {
    const old = new Map(before.map((r) => [r.id, JSON.stringify(r)]));
    return now.filter((r) => old.get(r.id) !== JSON.stringify(r));
  };
  const overlay = <T extends { id: string }>(remote: T[], local: T[]) => {
    const rows = new Map(remote.map((r) => [r.id, r]));
    for (const r of local) rows.set(r.id, r);
    return Array.from(rows.values());
  };

  return {
    products: overlay(cloud.products, unsent(current.products, sent.products)).filter(
      (p) => !stillDeleted.includes(p.id)
    ),
    sales: overlay(
      cloud.sales.map((s) => ({ ...s, synced: true })),
      unsent(current.sales, sent.sales)
    ).sort((a, b) => time(b.createdAt) - time(a.createdAt)),
    credits: overlay(
      cloud.credits.map((c) => ({ ...c, synced: true })),
      unsent(current.credits, sent.credits)
    ),
    syncQueue: pending,
    deletedProductIds: stillDeleted,
    settings: {
      ...current.settings,
      ...(pending.some((q) => q.type === 'SETTINGS_UPDATED') ? {} : cloud.settings),
      lastSyncedAt: cloud.serverSyncedAt,
    },
  };
}
