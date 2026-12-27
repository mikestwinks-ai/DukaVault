import React from 'react';
import { Settings, Store } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getCreditBalance } from '../../utils/format';
import { NAV_ITEMS, type NavProps } from './navItems';

export const Sidebar: React.FC<NavProps> = ({ activeTab, onNavigate }) => {
  const { state, isOnline, authUser, signIn } = useStore();
  const pendingChits = state.credits.filter((c) => getCreditBalance(c) > 0).length;
  const lowStockCount = state.products.filter((p) => p.stock <= p.lowStockThreshold).length;

  return (
      <aside className="hidden md:flex md:flex-col md:w-60 lg:w-64 shrink-0 border-r border-slate-800/90 bg-[#0B1222] sticky top-0 h-screen">
        <div className="h-[calc(3.5rem+var(--sat))] pt-safe px-5 flex items-center gap-2.5 border-b border-slate-800/80">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Store className="w-4 h-4" />
          </div>
          <span className="text-base font-extrabold tracking-tight text-slate-100 whitespace-nowrap">
            DukaVault
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count =
              item.id === 'credit'
                ? pendingChits
                : item.id === 'inventory'
                ? lowStockCount
                : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full min-h-[42px] flex items-center justify-between gap-2.5 px-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span
                    className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                      item.id === 'credit'
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-2.5">
          <div className="rounded-xl bg-[#1E293B] border border-slate-700/50 p-3">
            <p className="text-xs font-semibold text-slate-200 truncate">
              {authUser ? authUser.displayName || state.settings.shopName : state.settings.shopName}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400 truncate">
              {authUser ? authUser.email : state.settings.location}
            </p>
          </div>
          {!authUser && (
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={!isOnline}
              className="w-full min-h-[38px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-45 border border-emerald-500/35 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Sign in for Cloud Sync
            </button>
          )}
        </div>
      </aside>
  );
};
