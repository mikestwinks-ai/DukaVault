import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { DukaVaultState, RepaymentMethod, Sale, ShopSettings } from '../types/store';
import { createSeedData, DEFAULT_SETTINGS } from '../data/seed';
import { loadStoreState, mutateStore, requestPersistentStorage } from '../db/storeRepository';
import {
  applyCreditPayment,
  applyDeleteProduct,
  applySale,
  applySaveProduct,
  applySettings,
  applyStockAdjustment,
  buildProduct,
  type CompleteSaleInput,
  type ProductInput,
} from '../domain/operations';
import { useCloudSync } from '../hooks/useCloudSync';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useToasts } from '../hooks/useToasts';
import { generateId } from '../utils/format';

export type { CompleteSaleInput, ProductInput };

type Change = (current: DukaVaultState) => DukaVaultState;

interface StoreContextValue
  extends ReturnType<typeof useToasts>,
    Omit<ReturnType<typeof useCloudSync>, 'scheduleAutoSync'> {
  state: DukaVaultState;
  isHydrated: boolean;
  loadError: string | null;
  isOnline: boolean;
  saveProduct: (product: ProductInput) => Promise<boolean>;
  deleteProduct: (productId: string) => Promise<boolean>;
  adjustStock: (productId: string, delta: number) => Promise<boolean>;
  completeSale: (input: CompleteSaleInput) => Promise<Sale | null>;
  recordCreditPayment: (
    creditId: string,
    amount: number,
    method: RepaymentMethod,
    note?: string
  ) => Promise<boolean>;
  updateSettings: (patch: Partial<ShopSettings>) => Promise<boolean>;
  resetDemoData: () => Promise<void>;
}

const INITIAL_EMPTY_STATE: DukaVaultState = {
  products: [],
  sales: [],
  credits: [],
  syncQueue: [],
  deletedProductIds: [],
  settings: DEFAULT_SETTINGS,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<DukaVaultState>(INITIAL_EMPTY_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const toastApi = useToasts();
  const { showToast } = toastApi;
  const { isOnline } = useOnlineStatus(state.settings.simulateOffline);

  useEffect(() => {
    let active = true;
    void requestPersistentStorage();
    loadStoreState()
      .then((loaded) => {
        if (!active) return;
        setState(loaded);
        setIsHydrated(true);
      })
      .catch((error: unknown) => {
        console.error('Could not open shop data:', error);
        if (active) setLoadError('Your saved data could not be opened. Close the app and try again.');
      });
    return () => {
      active = false;
    };
  }, []);

  /** Persists a change, then shows it. The UI never gets ahead of the database. */
  const commit = useCallback(async (change: Change) => {
    const next = await mutateStore(change);
    setState(next);
    return next;
  }, []);

  const { scheduleAutoSync, ...cloud } = useCloudSync({
    state,
    isHydrated,
    isOnline,
    commit,
    showToast,
  });
  const willSync = isOnline && Boolean(cloud.authUser);

  /** A user action: commit, queue a sync, and report failures. */
  const save = useCallback(
    async (change: Change): Promise<boolean> => {
      try {
        await commit(change);
        scheduleAutoSync();
        return true;
      } catch (error) {
        console.error('Save failed:', error);
        showToast(error instanceof Error ? error.message : 'Could not save. Try again.', 'rose');
        return false;
      }
    },
    [commit, scheduleAutoSync, showToast]
  );

  const reportSaved = (online: string, offline: string) =>
    showToast(willSync ? online : offline, willSync ? 'emerald' : 'amber');

  const saveProduct = async (input: ProductInput) => {
    const product = buildProduct(input);
    const ok = await save((s) => applySaveProduct(s, product));
    if (ok) reportSaved(`Saved ${product.name}`, 'Saved locally · Queued for sync');
    return ok;
  };

  const deleteProduct = async (productId: string) => {
    const name = state.products.find((p) => p.id === productId)?.name ?? 'item';
    const ok = await save((s) => applyDeleteProduct(s, productId));
    if (ok) showToast(`Deleted ${name}`, 'slate');
    return ok;
  };

  const adjustStock = (productId: string, delta: number) =>
    save((s) => applyStockAdjustment(s, productId, delta));

  const completeSale = async (input: CompleteSaleInput) => {
    let sale: Sale | null = null;
    const ok = await save((s) => {
      const result = applySale(s, input);
      sale = result.sale;
      return result.state;
    });
    if (!ok) return null;
    const saved = sale as unknown as Sale;
    reportSaved(`Sale ${saved.receiptNo} saved & syncing`, `Sale ${saved.receiptNo} saved offline`);
    return saved;
  };

  const recordCreditPayment = async (
    creditId: string,
    amount: number,
    method: RepaymentMethod,
    note?: string
  ) => {
    const ok = await save((s) => applyCreditPayment(s, creditId, amount, method, note));
    if (ok) reportSaved('Payment saved & syncing', 'Payment saved offline');
    return ok;
  };

  const updateSettings = (patch: Partial<ShopSettings>) => save((s) => applySettings(s, patch));

  const resetDemoData = async () => {
    try {
      const next = await commit(() => ({
        ...createSeedData(),
        syncQueue: [
          {
            id: generateId('sq'),
            type: 'SETTINGS_UPDATED' as const,
            label: 'Restored demo catalog',
            payloadId: 'demo_reset',
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      showToast('Demo data restored', 'emerald');
      await cloud.syncNow(next);
    } catch (error) {
      console.error('Reset failed:', error);
      showToast('Could not reset the demo data', 'rose');
    }
  };

  return (
    <StoreContext.Provider
      value={{
        ...toastApi,
        ...cloud,
        state,
        isHydrated,
        loadError,
        isOnline,
        saveProduct,
        deleteProduct,
        adjustStock,
        completeSale,
        recordCreditPayment,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
