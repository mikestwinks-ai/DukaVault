import React, { useState } from 'react';
import {
  Bell,
  Wifi,
  WifiOff,
  RefreshCw,
  RotateCcw,
  Save,
  Smartphone,
  ShieldCheck,
  LogIn,
  LogOut,
  AlertCircle,
  UserCheck,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { useStore } from '../context/StoreContext';
import { formatShortDate, formatTime } from '../utils/format';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { requestNotificationPermission } from '../lib/localNotifications';

export const SettingsView: React.FC = () => {
  const {
    state,
    isOnline,
    isSyncing,
    syncError,
    authUser,
    authLoading,
    signIn,
    signInEmail,
    signUpEmail,
    resetEmailPassword,
    signOutAccount,
    syncNow,
    updateSettings,
    addCategory,
    renameCategory,
    deleteCategory,
    resetDemoData,
    showToast,
  } = useStore();
  const { settings, syncQueue } = state;

  const [shopName, setShopName] = useState(settings.shopName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [location, setLocation] = useState(settings.location);
  const [tagline, setTagline] = useState(settings.tagline);
  const [publicShopSlug, setPublicShopSlug] = useState(settings.publicShopSlug);
  const [confirmReset, setConfirmReset] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authActionLoading, setAuthActionLoading] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = publicShopSlug.trim().toLowerCase();
    if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      showToast('Shop URL must use lowercase letters, numbers, and hyphens.', 'amber');
      return;
    }
    const savedSlug = slug || settings.publicShopSlug || `shop-${Math.random().toString(36).slice(2, 8)}`;
    const saved = await updateSettings({
      shopName: shopName.trim() || settings.shopName,
      ownerName: ownerName.trim() || settings.ownerName,
      whatsappNumber: whatsappNumber.trim(),
      location: location.trim(),
      tagline: tagline.trim(),
      publicShopSlug: savedSlug,
    });
    if (saved) {
      setPublicShopSlug(savedSlug);
      showToast('Shop profile saved', 'emerald');
    }
  };

  const handleEmailAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthActionLoading(true);
    try {
      if (authMode === 'signup') {
        await signUpEmail(authEmail, authPassword);
        showToast('Account created. Your local shop can now sync.', 'emerald');
      } else {
        await signInEmail(authEmail, authPassword);
        showToast('Account connected. Your local shop will sync.', 'emerald');
      }
      setAuthPassword('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not connect this account.';
      console.error('Email authentication failed:', error);
      showToast(message, 'rose');
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!authEmail.trim()) {
      showToast('Enter your email address first.', 'amber');
      return;
    }
    try {
      await resetEmailPassword(authEmail);
      showToast('Password reset email sent.', 'emerald');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not send password reset email.';
      console.error('Password reset failed:', error);
      showToast(message, 'rose');
    }
  };

  const handleNotificationToggle = async (
    key: 'lowStockNotifications' | 'creditDueNotifications',
    enabled: boolean
  ) => {
    if (enabled && Capacitor.isNativePlatform()) {
      try {
        if (!(await requestNotificationPermission())) {
          showToast('Allow notifications in device settings to enable these alerts.', 'amber');
          return;
        }
      } catch (error) {
        console.error('Notification permission request failed:', error);
        showToast('Could not request notification permission.', 'rose');
        return;
      }
    }
    await updateSettings({ [key]: enabled });
  };

  const updateCategory = async (value: string) => {
    if (await addCategory(value)) {
      setNewCategory('');
      showToast('Category added.', 'emerald');
    }
  };

  return (
    <div className="space-y-5 pb-24 md:pb-8 max-w-3xl animate-fade-in">
      <div>
        <p className="text-xs font-medium text-slate-400">
          Cloud account, offline sync queue &amp; public catalog details
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
          Shop Settings
        </h1>
      </div>

      {/* Cloud Account & Sign-In Card */}
      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center border shrink-0 ${
                authUser
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {authUser ? <UserCheck className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-100 truncate">
                {authLoading
                  ? 'Checking account...'
                  : authUser
                  ? authUser.displayName || 'Signed in'
                  : 'Cloud Account Backup'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {authUser
                  ? authUser.email
                  : 'Keep working offline. Sign in when you want to back up and sync this shop.'}
              </p>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              onClick={() => void signOutAccount()}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 text-xs font-semibold text-slate-200 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={authLoading || !isOnline}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 text-xs font-bold text-slate-950 cursor-pointer shrink-0 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Continue with Google</span>
            </button>
          )}
        </div>

        {!authUser && (
          <div className="space-y-3 border-t border-slate-700/50 pt-4">
            <form onSubmit={(event) => void handleEmailAuth(event)} className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-300">
                {authMode === 'signin' ? 'Sign in with email' : 'Create an account'}
              </p>
              <input
                type="email"
                required
                autoComplete="email"
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                placeholder="Email address"
                className="w-full min-h-[42px] rounded-xl bg-[#0F172A] border border-slate-700 px-3.5 text-sm text-slate-100"
              />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                placeholder="Password (at least 6 characters)"
                className="w-full min-h-[42px] rounded-xl bg-[#0F172A] border border-slate-700 px-3.5 text-sm text-slate-100"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  disabled={authActionLoading || !isOnline}
                  className="min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 text-xs font-bold text-slate-950"
                >
                  {authActionLoading ? 'Connecting...' : authMode === 'signin' ? 'Sign In' : 'Create Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
                  className="text-xs font-semibold text-emerald-300"
                >
                  {authMode === 'signin' ? 'Create an account' : 'Already have an account? Sign in'}
                </button>
                {authMode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => void handlePasswordReset()}
                    className="text-xs text-slate-400 hover:text-slate-200"
                  >
                    Reset password
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {syncError && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{syncError}</span>
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-300">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Offline Device Notifications</h2>
            <p className="text-xs text-slate-400">Scheduled locally on this device; no internet needed.</p>
          </div>
        </div>
        {([
          ['lowStockNotifications', 'Low-stock alerts', 'Notify when a sale reaches or drops below a product threshold.'],
          ['creditDueNotifications', 'Customer credit due dates', 'Notify when an unpaid chit reaches or passes its due date.'],
        ] as const).map(([key, label, detail]) => (
          <div key={key} className="flex items-center justify-between gap-4 border-t border-slate-700/50 pt-3">
            <div>
              <p className="text-sm font-semibold text-slate-200">{label}</p>
              <p className="text-xs text-slate-400">{detail}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings[key]}
              onClick={() => void handleNotificationToggle(key, !settings[key])}
              className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent ${
                settings[key] ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow transition ${
                settings[key] ? 'translate-x-5' : 'translate-x-0'
              }`} />
            </button>
          </div>
        ))}
      </section>

      {/* Offline & Sync Queue Card */}
      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`h-10 w-10 rounded-xl flex items-center justify-center border shrink-0 ${
                isOnline
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                {!isOnline
                  ? 'Offline Mode · Saved Locally'
                  : authUser
                  ? syncQueue.length > 0
                    ? `Online · ${syncQueue.length} pending`
                    : 'Online · Synced'
                  : 'Online · Local Only'}
              </h2>
              <p className="text-xs text-slate-400">
                {syncQueue.length > 0
                  ? `${syncQueue.length} local ${syncQueue.length === 1 ? 'change' : 'changes'} will auto-sync when online & signed in`
                  : settings.lastSyncedAt
                  ? `Last synced ${formatShortDate(settings.lastSyncedAt)} at ${formatTime(settings.lastSyncedAt)}`
                  : 'Ready to save offline'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void syncNow()}
            disabled={!isOnline || !authUser || isSyncing}
            className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-45 border border-slate-600 px-4 text-xs font-semibold text-slate-100 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        </div>

        {/* Toggle to test offline mode cleanly */}
        <div className="pt-3 border-t border-slate-700/50 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-200">Simulate Offline Mode</p>
            <p className="text-xs text-slate-400">
              Test power-cut mode: queue changes locally, then turn off to auto-sync.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.simulateOffline}
            onClick={() =>
              updateSettings({ simulateOffline: !settings.simulateOffline })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              settings.simulateOffline ? 'bg-amber-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                settings.simulateOffline ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {syncQueue.length > 0 && (
          <div className="rounded-xl bg-[#0F172A] border border-amber-500/25 p-3 space-y-1.5">
            <p className="text-[11px] font-semibold text-amber-300">Pending Sync Queue</p>
            {syncQueue.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs text-slate-300"
              >
                <span className="truncate">{item.label}</span>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                  {formatTime(item.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Install PWA Card */}
      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100">Install on Your Phone</h2>
            <p className="text-xs text-slate-400">
              Works offline from your home screen with dark battery-saving contrast.
            </p>
          </div>
        </div>
        <PWAInstallButton variant="card" />
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Data saves instantly on your device and syncs automatically once online.</span>
        </p>
      </section>

      {/* Shop Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-slate-100">Shop Profile &amp; WhatsApp</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Shop Name
            </label>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Owner Name
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              WhatsApp Number (with 256)
            </label>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="256772410890"
              className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Location / Area
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Kisementi, Kampala"
              className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Public Shop URL Slug
          </label>
          <input
            type="text"
            value={publicShopSlug}
            onChange={(event) => setPublicShopSlug(event.target.value)}
            placeholder="amina-general-store"
            pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*"
            className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
          />
          <p className="mt-1 text-[11px] text-slate-500">Share link ends in /shop/{publicShopSlug || 'your-shop-slug'}.</p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Public Catalog Tagline
          </label>
          <textarea
            rows={2}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm text-slate-100 resize-none"
          />
        </div>
        <button
          type="submit"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 cursor-pointer transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>Save Profile</span>
        </button>
      </form>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-100">Inventory Categories</h2>
          <p className="mt-1 text-xs text-slate-400">Changes are saved offline and shared with your public catalog.</p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const value = newCategory.trim();
            if (!value) return;
            if (settings.categories.some((item) => item.toLowerCase() === value.toLowerCase())) {
              showToast('That category already exists.', 'amber');
              return;
            }
            void updateCategory(value);
          }}
          className="flex gap-2"
        >
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="New category name"
            className="min-w-0 flex-1 min-h-[42px] rounded-xl bg-[#0F172A] border border-slate-700 px-3 text-sm text-slate-100"
          />
          <button type="submit" className="min-h-[42px] rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950">Add</button>
        </form>
        <div className="divide-y divide-slate-700/50">
          {settings.categories.map((category) => (
            <div key={category} className="py-2.5 flex items-center gap-2">
              {editingCategory === category ? (
                <>
                  <input
                    value={editingCategoryName}
                    onChange={(event) => setEditingCategoryName(event.target.value)}
                    className="min-w-0 flex-1 min-h-[38px] rounded-lg bg-[#0F172A] border border-slate-700 px-3 text-sm text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const target = editingCategoryName.trim();
                      if (!target || settings.categories.some((item) => item !== category && item.toLowerCase() === target.toLowerCase())) {
                        showToast('Enter a unique category name.', 'amber');
                        return;
                      }
                      if (await renameCategory(category, target)) {
                        setEditingCategory(null);
                        showToast('Category renamed.', 'emerald');
                      }
                    }}
                    className="text-xs font-semibold text-emerald-300"
                  >Save</button>
                  <button type="button" onClick={() => setEditingCategory(null)} className="text-xs text-slate-400">Cancel</button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-slate-200">{category}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategory(category);
                      setEditingCategoryName(category);
                    }}
                    className="text-xs font-semibold text-slate-300"
                  >Rename</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (settings.categories.length === 1) {
                        showToast('Add another category before deleting the last one.', 'amber');
                        return;
                      }
                      if (await deleteCategory(category)) showToast('Category deleted; its products were moved to another category.', 'slate');
                    }}
                    className="text-xs font-semibold text-rose-300"
                  >Delete</button>
                </>
              )}
            </div>
          ))}
          {!settings.categories.length && (
            <p className="py-2 text-xs text-slate-400">No categories yet. Add one here or select a preset during setup.</p>
          )}
        </div>
      </section>

      {/* Reset Demo Data */}
      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-100">Reset Demo Data</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Restore the 6 sample products, today&apos;s sales, and 3 credit ledger entries.
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/40 text-rose-400 font-semibold text-xs px-4 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="min-h-[40px] rounded-xl bg-slate-700 text-slate-200 text-xs font-semibold px-3 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await resetDemoData();
                setConfirmReset(false);
              }}
              className="min-h-[40px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold px-4 cursor-pointer"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
