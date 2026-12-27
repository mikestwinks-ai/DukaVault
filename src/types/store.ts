export type ProductCategory = string;

export type PaymentMethod = 'Cash' | 'MTN MoMo' | 'Airtel Money' | 'Credit';

export type RepaymentMethod = Exclude<PaymentMethod, 'Credit'>;

export type AppTab =
  | 'dashboard'
  | 'inventory'
  | 'pos'
  | 'credit'
  | 'catalog'
  | 'reports'
  | 'settings';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  costPrice: number; // UGX
  sellingPrice: number; // UGX
  stock: number;
  lowStockThreshold: number;
  imageUrl?: string; // Generated asset path or base64 data URL
  description?: string;
  updatedAt: string; // ISO string
}

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface Sale {
  id: string;
  receiptNo: string;
  items: SaleItem[];
  totalAmount: number; // UGX
  totalCost: number; // UGX
  profit: number; // UGX
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
  creditId?: string;
  createdAt: string; // ISO string
  synced: boolean;
}

export interface CreditPayment {
  id: string;
  amount: number; // UGX
  method: RepaymentMethod;
  note?: string;
  paidAt: string; // ISO string
}

export interface CreditItemSnapshot {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  saleDate: string;
  receiptNo: string;
}

export interface CreditAccount {
  id: string;
  customerName: string;
  customerPhone: string;
  items: CreditItemSnapshot[];
  totalOwed: number; // Original credit total in UGX
  amountPaid: number; // Sum of partial/full repayments
  dueDate: string; // YYYY-MM-DD
  payments: CreditPayment[];
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  synced: boolean;
}

export interface SyncQueueItem {
  id: string;
  type:
    | 'PRODUCT_SAVED'
    | 'PRODUCT_DELETED'
    | 'STOCK_ADJUSTED'
    | 'SALE_CREATED'
    | 'CREDIT_PAYMENT'
    | 'SETTINGS_UPDATED';
  label: string;
  payloadId: string;
  createdAt: string; // ISO string
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  whatsappNumber: string; // e.g. 256772123456
  location: string;
  tagline: string;
  categories: ProductCategory[];
  publicShopSlug: string;
  onboardingCompleted: boolean;
  lowStockNotifications: boolean;
  creditDueNotifications: boolean;
  simulateOffline: boolean;
  lastSyncedAt: string | null;
}

export interface DukaVaultState {
  products: Product[];
  sales: Sale[];
  credits: CreditAccount[];
  syncQueue: SyncQueueItem[];
  deletedProductIds?: string[];
  settings: ShopSettings;
}
