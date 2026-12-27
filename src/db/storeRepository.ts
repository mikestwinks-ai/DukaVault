import type { Table } from 'dexie';
import type { DukaVaultState, ShopSettings, SyncQueueItem } from '../types/store';
import { DEFAULT_SETTINGS } from '../data/seed';
import { db } from './database';
import { readLegacyState } from './legacy';

const TABLES = [db.products, db.sales, db.credits, db.meta] as const;

/** Newest first, matching the order the UI has always shown. */
const byNewest = <T extends { createdAt: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt);

async function readState(): Promise<DukaVaultState | null> {
  const settings = await db.meta.get('settings');
  if (!settings) return null;

  const [products, sales, credits, queue, deleted, order] = await Promise.all([
    db.products.toArray(),
    db.sales.toArray(),
    db.credits.toArray(),
    db.meta.get('syncQueue'),
    db.meta.get('deletedProductIds'),
    db.meta.get('productOrder'),
  ]);
  const position = new Map(
    ((order?.value as string[] | undefined) ?? []).map((id, index) => [id, index])
  );

  const savedSettings = settings.value as Partial<ShopSettings>;
  const categories =
    savedSettings.categories ??
    Array.from(new Set(products.map((product) => product.category).filter(Boolean)));

  return {
    products: products.sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0)),
    sales: sales.sort(byNewest),
    credits: credits.sort(byNewest),
    syncQueue: (queue?.value as SyncQueueItem[] | undefined) ?? [],
    deletedProductIds: (deleted?.value as string[] | undefined) ?? [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...savedSettings,
      categories,
      onboardingCompleted: savedSettings.onboardingCompleted ?? products.length > 0,
    },
  };
}

/** Writes only the records that differ between two snapshots. */
async function writeRows<T extends { id: string }>(
  table: Table<T, string>,
  before: T[],
  after: T[]
): Promise<void> {
  const previous = new Map(before.map((row) => [row.id, row]));
  const changed = after.filter((row) => previous.get(row.id) !== row);
  const kept = new Set(after.map((row) => row.id));
  const removed = before.filter((row) => !kept.has(row.id)).map((row) => row.id);
  if (changed.length) await table.bulkPut(changed);
  if (removed.length) await table.bulkDelete(removed);
}

async function writeState(before: DukaVaultState | null, after: DukaVaultState): Promise<void> {
  await writeRows(db.products, before?.products ?? [], after.products);
  await writeRows(db.sales, before?.sales ?? [], after.sales);
  await writeRows(db.credits, before?.credits ?? [], after.credits);
  await db.meta.bulkPut([
    { key: 'settings', value: after.settings },
    { key: 'syncQueue', value: after.syncQueue },
    { key: 'deletedProductIds', value: after.deletedProductIds ?? [] },
    { key: 'productOrder', value: after.products.map((p) => p.id) },
  ]);
}

/**
 * Loads the shop. On first run, imports legacy data when present and otherwise
 * creates a blank local shop. Demo data is only loaded by an explicit reset.
 */
export async function loadStoreState(): Promise<DukaVaultState> {
  const existing = await db.transaction('r', TABLES, readState);
  if (existing) {
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(existing.settings.publicShopSlug)) return existing;
    return db.transaction('rw', TABLES, async () => {
      const current = await readState();
      if (!current) throw new Error('Shop data disappeared while loading.');
      if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(current.settings.publicShopSlug)) return current;
      const shopNameSlug =
        current.settings.shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
        'shop';
      const migrated = {
        ...current,
        settings: {
          ...current.settings,
          publicShopSlug: `${shopNameSlug}-${Math.random().toString(36).slice(2, 7)}`,
        },
      };
      await writeState(current, migrated);
      return migrated;
    });
  }

  const initial = (await readLegacyState()) ?? {
    products: [],
    sales: [],
    credits: [],
    syncQueue: [],
    deletedProductIds: [],
    settings: DEFAULT_SETTINGS,
  };

  return db.transaction('rw', TABLES, async () => {
    // Another tab may have initialised the database while we were reading.
    const raced = await readState();
    if (raced) return raced;
    await writeState(null, initial);
    return (await readState())!;
  });
}

/**
 * Atomically reads the latest saved state, applies `change`, and persists the
 * result. If `change` throws or any write fails, nothing is saved.
 */
export function mutateStore(
  change: (current: DukaVaultState) => DukaVaultState
): Promise<DukaVaultState> {
  return db.transaction('rw', TABLES, async () => {
    const current = await readState();
    if (!current) throw new Error('Shop data is not ready yet.');
    const next = change(current);
    if (next !== current) await writeState(current, next);
    return next;
  });
}

/** Asks the browser not to evict our data when storage runs low. */
export async function requestPersistentStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Unsupported: data is still stored, just without the eviction guarantee.
  }
}
