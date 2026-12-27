import React, { useEffect, useState } from 'react';
import { Store } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import type { AppTab, Sale } from './types/store';
import { DashboardView } from './pages/DashboardView';
import { InventoryView } from './pages/InventoryView';
import { QuickSaleView } from './pages/QuickSaleView';
import { CreditBookView } from './pages/CreditBookView';
import { CatalogView } from './pages/CatalogView';
import { SettingsView } from './pages/SettingsView';
import { SetupView } from './pages/SetupView';
import { ReportsView } from './pages/ReportsView';
import { ReceiptModal } from './components/ReceiptModal';
import { ToastStack } from './components/Toast';
import { AppHeader } from './components/layout/AppHeader';
import { BottomNav } from './components/layout/BottomNav';
import { Sidebar } from './components/layout/Sidebar';

const DukaVaultShell: React.FC = () => {
  const { state, isHydrated, loadError } = useStore();
  const [shopRoute, setShopRoute] = useState(() => parseShopRoute());
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [inventoryFilter, setInventoryFilter] = useState<string | undefined>(undefined);
  const [activeReceipt, setActiveReceipt] = useState<Sale | null>(null);

  useEffect(() => {
    const handlePop = () => {
      setShopRoute(parseShopRoute());
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = (tab: AppTab, options?: { filter?: string }) => {
    if (options?.filter) {
      setInventoryFilter(options.filter);
    } else if (tab !== 'inventory') {
      setInventoryFilter(undefined);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const exitShopRoute = () => {
    window.history.pushState({}, '', '/');
    setShopRoute({ isShopRoute: false, merchantId: null });
    setActiveTab('dashboard');
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
          <Store className="w-5 h-5 text-emerald-400" />
        </div>
        <p className="text-sm font-semibold text-slate-300">{loadError ?? 'Loading DukaVault...'}</p>
      </div>
    );
  }

  if (shopRoute.isShopRoute) {
    return (
      <>
        <CatalogView
          standalone
          merchantId={shopRoute.merchantId ?? undefined}
          onExitStandalone={exitShopRoute}
        />
        <ToastStack />
      </>
    );
  }

  if (!state.settings.onboardingCompleted) return <SetupView />;

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 flex">
      <Sidebar activeTab={activeTab} onNavigate={navigate} />

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <AppHeader activeTab={activeTab} onNavigate={navigate} />

        {/* Active View */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-[var(--sab)]">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigate={navigate}
              onViewReceipt={(sale) => setActiveReceipt(sale)}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryView initialFilter={inventoryFilter} />
          )}
          {activeTab === 'pos' && (
            <QuickSaleView onSaleCompleted={(sale) => setActiveReceipt(sale)} />
          )}
          {activeTab === 'credit' && <CreditBookView />}
          {activeTab === 'catalog' && <CatalogView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      <BottomNav activeTab={activeTab} onNavigate={navigate} />

      <ReceiptModal
        sale={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
      <ToastStack />
    </div>
  );
};

export default function App() {
  return (
    <StoreProvider>
      <DukaVaultShell />
    </StoreProvider>
  );
}

function parseShopRoute(): { isShopRoute: boolean; merchantId: string | null } {
  if (typeof window === 'undefined') return { isShopRoute: false, merchantId: null };
  const match = window.location.pathname.match(/^\/shop(?:\/([^/]+))?\/?$/);
  if (!match) return { isShopRoute: false, merchantId: null };
  return {
    isShopRoute: true,
    merchantId: match[1] ? decodeURIComponent(match[1]) : null,
  };
}
