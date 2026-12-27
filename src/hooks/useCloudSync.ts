import { useCallback, useEffect, useRef, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, type User } from 'firebase/auth';
import type { DukaVaultState } from '../types/store';
import { applyPushResult, mergeCloudWithLocal, type CloudDataSnapshot } from '../domain/sync';
import {
  auth,
  authFetch,
  createEmailAccount,
  logOut,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import { fetchOwnedPublicShopSettings, publishPublicShop } from '../lib/publicShops';
import type { ToastMessage } from './useToasts';

interface CloudSyncOptions {
  state: DukaVaultState;
  isHydrated: boolean;
  isOnline: boolean;
  commit: (change: (current: DukaVaultState) => DukaVaultState) => Promise<DukaVaultState>;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
}

export function useCloudSync({ state, isHydrated, isOnline, commit, showToast }: CloudSyncOptions) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const prevOnlineRef = useRef(isOnline);
  const stateRef = useRef(state);
  stateRef.current = state;
  const authUserRef = useRef<User | null>(authUser);
  authUserRef.current = authUser;
  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;
  const isSyncingRef = useRef(false);
  const syncDebounceRef = useRef<number | null>(null);
  const scheduleRef = useRef<() => void>(() => {});
  const bootstrappedUidRef = useRef<string | null>(null);
  const completedBootstrapUidRef = useRef<string | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (!user) {
        bootstrappedUidRef.current = null;
        completedBootstrapUidRef.current = null;
        setSyncError(null);
      }
    });
    void getRedirectResult(auth).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Google sign-in failed.';
      setSyncError(message);
      showToast(message, 'rose');
    });
    return () => unsubscribe();
  }, [showToast]);

  // Push local snapshot to Cloud SQL
  const syncNow = useCallback(
    async (overrideState?: DukaVaultState) => {
      if (!authUserRef.current || !isOnlineRef.current || isSyncingRef.current) {
        return;
      }
      // Set synchronously so two callers cannot push at once.
      isSyncingRef.current = true;
      const snapshot = overrideState ?? stateRef.current;
      const queuedCount = snapshot.syncQueue.length;
      setIsSyncing(true);
      setSyncError(null);

      try {
        const res = await authFetch('/api/sync/push', {
          method: 'POST',
          body: JSON.stringify({
            products: snapshot.products,
            deletedProductIds: snapshot.deletedProductIds ?? [],
            sales: snapshot.sales,
            credits: snapshot.credits,
            settings: {
              shopName: snapshot.settings.shopName,
              ownerName: snapshot.settings.ownerName,
              whatsappNumber: snapshot.settings.whatsappNumber,
              location: snapshot.settings.location,
              tagline: snapshot.settings.tagline,
            },
          }),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || 'Could not sync changes right now.');
        }

        const body = (await res.json()) as { data: CloudDataSnapshot };
        const next = await commit((current) => applyPushResult(current, snapshot, body.data));
        if (next.syncQueue.length > 0) {
          // Changes made while the request was in flight.
          window.setTimeout(() => scheduleRef.current(), 0);
        }

        if (queuedCount > 0) {
          showToast(
            `Synced ${queuedCount} local ${queuedCount === 1 ? 'change' : 'changes'} to cloud`,
            'emerald'
          );
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Sync paused — changes kept locally.';
        setSyncError(message);
        console.error('Cloud sync failed:', error);
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [commit, showToast]
  );

  // Schedule automatic debounced cloud push whenever mutations occur while online & signed in
  const scheduleAutoSync = useCallback(() => {
    if (!authUserRef.current || !isOnlineRef.current) return;
    if (syncDebounceRef.current) {
      window.clearTimeout(syncDebounceRef.current);
    }
    syncDebounceRef.current = window.setTimeout(() => {
      void syncNow();
    }, 500);
  }, [syncNow]);
  scheduleRef.current = scheduleAutoSync;

  useEffect(() => {
    return () => {
      if (syncDebounceRef.current) {
        window.clearTimeout(syncDebounceRef.current);
      }
    };
  }, []);

  // Bootstrap & merge cloud state once when user signs in while online
  useEffect(() => {
    if (!isHydrated || !authUser || !isOnline) return;
    if (bootstrappedUidRef.current === authUser.uid) return;
    bootstrappedUidRef.current = authUser.uid;

    let cancelled = false;
    const bootstrap = async () => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        const res = await authFetch('/api/sync/bootstrap');
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || 'Could not reach cloud account.');
        }
        const payload = (await res.json()) as { data: CloudDataSnapshot };
        if (cancelled) return;

        const cloud = payload.data;
        try {
          const publicShop = await fetchOwnedPublicShopSettings(authUser.uid);
          if (publicShop && !cancelled) {
            await commit((local) => {
              const hasLocalSettings = local.syncQueue.some((item) => item.type === 'SETTINGS_UPDATED');
              return {
                ...local,
                settings: {
                  ...local.settings,
                  categories: hasLocalSettings ? local.settings.categories : publicShop.categories,
                  publicShopSlug: hasLocalSettings
                    ? local.settings.publicShopSlug
                    : publicShop.slug,
                  onboardingCompleted: true,
                },
              };
            });
          }
        } catch (error) {
          if (!cancelled) {
            console.error('Could not load the public shop profile:', error);
            setSyncError('Public shop details could not be loaded; cloud backup will continue.');
          }
        }
        const cloudIsEmpty =
          cloud.products.length === 0 &&
          cloud.sales.length === 0 &&
          cloud.credits.length === 0 &&
          !cloud.settings;

        if (cloudIsEmpty) {
          // Brand-new cloud account: back up current local IndexedDB store immediately
          await syncNow(stateRef.current);
          showToast('Local shop backed up to your cloud account', 'emerald');
        } else {
          const merged = await commit((local) => mergeCloudWithLocal(cloud, local));
          if (merged.syncQueue.length > 0 || (merged.deletedProductIds?.length ?? 0) > 0) {
            await syncNow(merged);
          } else {
            showToast('Cloud account connected · Up to date', 'emerald');
          }
        }
        completedBootstrapUidRef.current = authUser.uid;
      } catch (error) {
        if (cancelled) return;
        bootstrappedUidRef.current = null;
        const message =
          error instanceof Error ? error.message : 'Unable to connect to cloud sync.';
        setSyncError(message);
        console.error('Bootstrap failed:', error);
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
        }
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [isHydrated, authUser, isOnline, commit, syncNow, showToast]);

  // Auto-flush queued IndexedDB changes whenever connectivity returns
  useEffect(() => {
    const wasOnline = prevOnlineRef.current;
    prevOnlineRef.current = isOnline;
    if (!wasOnline && isOnline && isHydrated && authUser) {
      if (
        stateRef.current.syncQueue.length > 0 ||
        (stateRef.current.deletedProductIds?.length ?? 0) > 0
      ) {
        void syncNow();
      } else {
        showToast('Back online · All records synced', 'emerald');
      }
    }
  }, [isOnline, isHydrated, authUser, syncNow, showToast]);

  const publicCatalogSnapshot = JSON.stringify({
    shop: {
      name: state.settings.shopName,
      location: state.settings.location,
      tagline: state.settings.tagline,
      whatsappNumber: state.settings.whatsappNumber,
      categories: state.settings.categories,
      slug: state.settings.publicShopSlug,
    },
    products: state.products,
  });
  const publishedSnapshotRef = useRef('');
  const publicationQueueRef = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (
      !isHydrated ||
      !isOnline ||
      !authUser ||
      completedBootstrapUidRef.current !== authUser.uid ||
      !state.settings.onboardingCompleted ||
      !state.settings.publicShopSlug
    ) return;
    const publicationKey = `${authUser.uid}:${publicCatalogSnapshot}`;
    if (publishedSnapshotRef.current === publicationKey) return;
    let cancelled = false;
    const publication = publicationQueueRef.current
      .catch(() => {})
      .then(async () => {
        if (cancelled || publishedSnapshotRef.current === publicationKey) return;
        try {
          await publishPublicShop(state, authUser.uid);
          if (!cancelled) publishedSnapshotRef.current = publicationKey;
        } catch (error) {
          if (cancelled) return;
          const message =
            error instanceof Error ? error.message : 'Could not publish the public catalog.';
          setSyncError(message);
          console.error('Public catalog publish failed:', error);
        }
      });
    publicationQueueRef.current = publication;
    return () => {
      cancelled = true;
    };
  }, [isHydrated, isOnline, authUser, state, publicCatalogSnapshot]);

  const signIn = useCallback(async () => {
    try {
      setSyncError(null);
      await signInWithGoogle();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Sign-in was cancelled or failed.';
      setSyncError(message);
      showToast('Sign-in cancelled', 'amber');
    }
  }, [showToast]);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const signUpEmail = useCallback(async (email: string, password: string) => {
    await createEmailAccount(email, password);
  }, []);

  const resetEmailPassword = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const signOutAccount = useCallback(async () => {
    try {
      await logOut();
      showToast('Signed out · Local data remains safe offline', 'slate');
    } catch (error) {
      console.error('Sign out failed:', error);
    }
  }, [showToast]);

  return {
    isSyncing,
    syncError,
    authUser,
    authLoading,
    syncNow,
    scheduleAutoSync,
    signIn,
    signInEmail,
    signUpEmail,
    resetEmailPassword,
    signOutAccount,
  };
}
