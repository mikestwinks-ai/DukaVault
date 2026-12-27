import Dexie from 'dexie';
import type { DukaVaultState } from '../types/store';

/** Read-only access to data saved by earlier builds. Never modified or deleted. */
const LEGACY_DB = 'dukavault_offline_db';
const LEGACY_STORE = 'kv_store';
const LEGACY_KEY = 'dukavault_state_v1';

function isState(value: unknown): value is DukaVaultState {
  return Boolean(value) && Array.isArray((value as DukaVaultState).products);
}

async function readLegacyIndexedDB(): Promise<DukaVaultState | null> {
  if (!(await Dexie.exists(LEGACY_DB))) return null;
  const legacy = new Dexie(LEGACY_DB);
  try {
    await legacy.open();
    if (!legacy.tables.some((t) => t.name === LEGACY_STORE)) return null;
    const value: unknown = await legacy.table(LEGACY_STORE).get(LEGACY_KEY);
    return isState(value) ? value : null;
  } finally {
    legacy.close();
  }
}

function readLegacyLocalStorage(): DukaVaultState | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function readLegacyState(): Promise<DukaVaultState | null> {
  return (await readLegacyIndexedDB()) ?? readLegacyLocalStorage();
}
