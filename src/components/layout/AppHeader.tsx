import React from 'react';
import { RefreshCw, Settings, Store, Wifi, WifiOff } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PWAInstallButton } from '../PWAInstallButton';
import type { NavProps } from './navItems';

export const AppHeader: React.FC<NavProps> = ({ activeTab, onNavigate }) => {
  const { state, isOnline, isSyncing, authUser, signIn } = useStore();
  const queueCount = state.syncQueue.length;

  return (
        <header className="sticky top-0 z-30 h-[calc(3.5rem+var(--sat))] bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-3 pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Store className="w-3.5 h-3.5" />
            </div>
            <span className="md:hidden text-base font-extrabold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
              DukaVault
            </span>

            {/* Visible Connectivity / Sync Status Badge */}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSyncing
                  ? 'bg-slate-800 border-slate-600 text-slate-200'
                  : isOnline
                  ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
              }`}
              title="Tap to manage offline mode and sync queue"
            >
              {isSyncing ? (
                <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
              ) : isOnline ? (
                <Wifi className="w-3 h-3 shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {isSyncing
                  ? 'Syncing...'
                  : !isOnline
                  ? 'Offline Mode · Saved Locally'
                  : authUser
                  ? queueCount > 0
                    ? 'Online · Pending Sync'
                    : 'Online · Synced'
                  : 'Online · Local Mode'}
              </span>
              <span className="sm:hidden">
                {isSyncing ? 'Syncing' : isOnline ? (authUser ? 'Synced' : 'Local') : 'Offline'}
              </span>
              {queueCount > 0 && !isSyncing && (
                <span className="font-mono tabular-nums text-[10px] px-1 rounded bg-amber-500/25 text-amber-200">
                  {queueCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!authUser && isOnline && (
              <button
                type="button"
                onClick={() => void signIn()}
                className="hidden sm:inline-flex items-center min-h-[36px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-3 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`md:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#1E293B] border-slate-700/70 text-slate-300 hover:text-slate-100'
              }`}
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
  );
};
