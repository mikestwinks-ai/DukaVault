import { BookOpenCheck, FileBarChart, LayoutDashboard, Package, Store, Zap } from 'lucide-react';
import type { AppTab } from '../../types/store';

export interface NavProps {
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
}

export const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', shortLabel: 'Stock', icon: Package },
  { id: 'pos', label: 'Quick Sale', shortLabel: 'Sale', icon: Zap },
  { id: 'credit', label: 'Credit Book', shortLabel: 'Credit', icon: BookOpenCheck },
  { id: 'catalog', label: 'Catalog', shortLabel: 'Catalog', icon: Store },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: FileBarChart },
];
