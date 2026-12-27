import type {
  CreditAccount,
  DukaVaultState,
  PaymentMethod,
  Product,
  RepaymentMethod,
  Sale,
  SaleItem,
  ShopSettings,
  SyncQueueItem,
} from '../types/store';
import { generateId, getFutureDateISO, nextReceiptNo } from '../utils/format';

/** Pure business rules: each takes the current state and returns a new one. */

export interface CompleteSaleInput {
  items: SaleItem[];
  paymentMethod: PaymentMethod;
  customerName?: string;
  customerPhone?: string;
  dueDate?: string;
}

export type ProductInput = Omit<Product, 'id' | 'updatedAt'> & { id?: string };

function queued(
  state: DukaVaultState,
  type: SyncQueueItem['type'],
  label: string,
  payloadId: string,
  createdAt: string
): SyncQueueItem[] {
  return [...state.syncQueue, { id: generateId('sq'), type, label, payloadId, createdAt }];
}

export function applySale(
  state: DukaVaultState,
  input: CompleteSaleInput
): { state: DukaVaultState; sale: Sale } {
  if (input.items.length === 0) throw new Error('The cart is empty.');

  const isCredit = input.paymentMethod === 'Credit';
  const customerName = input.customerName?.trim() || undefined;
  const customerPhone = input.customerPhone?.trim() || undefined;
  if (isCredit && !customerName) throw new Error('A credit sale needs a customer name.');

  const quantities = new Map<string, number>();
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`${item.name} is out of stock. Remove it from the cart.`);
    }
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }
  for (const [productId, quantity] of quantities) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) throw new Error('An item in the cart no longer exists.');
    if (product.stock < quantity) {
      throw new Error(`Only ${product.stock} of ${product.name} left in stock.`);
    }
  }

  const now = new Date().toISOString();
  const totalAmount = input.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const totalCost = input.items.reduce((sum, i) => sum + i.unitCost * i.quantity, 0);
  const receiptNo = nextReceiptNo(state.sales);
  const creditId = isCredit ? generateId('cred') : undefined;

  const sale: Sale = {
    id: generateId('sale'),
    receiptNo,
    items: input.items.map((item) => ({ ...item })),
    totalAmount,
    totalCost,
    profit: totalAmount - totalCost,
    paymentMethod: input.paymentMethod,
    customerName,
    customerPhone,
    creditId,
    createdAt: now,
    synced: false,
  };

  const products = state.products.map((p) => {
    const sold = quantities.get(p.id);
    return sold ? { ...p, stock: p.stock - sold, updatedAt: now } : p;
  });

  let credits = state.credits;
  if (creditId && customerName) {
    const credit: CreditAccount = {
      id: creditId,
      customerName,
      customerPhone: customerPhone ?? '',
      items: input.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        saleDate: now,
        receiptNo,
      })),
      totalOwed: totalAmount,
      amountPaid: 0,
      dueDate: input.dueDate || getFutureDateISO(7),
      payments: [],
      createdAt: now,
      updatedAt: now,
      synced: false,
    };
    credits = [credit, ...state.credits];
  }

  return {
    sale,
    state: {
      ...state,
      products,
      sales: [sale, ...state.sales],
      credits,
      syncQueue: queued(state, 'SALE_CREATED', `Sale ${receiptNo} (${input.paymentMethod})`, sale.id, now),
    },
  };
}

export function applyCreditPayment(
  state: DukaVaultState,
  creditId: string,
  amount: number,
  method: RepaymentMethod,
  note?: string
): DukaVaultState {
  const target = state.credits.find((c) => c.id === creditId);
  if (!target) return state;
  const applied = Math.min(Math.max(0, target.totalOwed - target.amountPaid), Math.round(amount));
  if (!(applied > 0)) return state;

  const now = new Date().toISOString();
  const updated: CreditAccount = {
    ...target,
    amountPaid: target.amountPaid + applied,
    payments: [
      { id: generateId('pay'), amount: applied, method, note: note?.trim() || undefined, paidAt: now },
      ...target.payments,
    ],
    updatedAt: now,
    synced: false,
  };
  return {
    ...state,
    credits: state.credits.map((c) => (c.id === creditId ? updated : c)),
    syncQueue: queued(state, 'CREDIT_PAYMENT', `Payment from ${target.customerName} (${method})`, creditId, now),
  };
}

export function buildProduct(input: ProductInput): Product {
  return {
    ...input,
    id: input.id || generateId('prod'),
    sku: input.sku.trim() || `SKU-${Math.floor(100 + Math.random() * 900)}`,
    name: input.name.trim(),
    updatedAt: new Date().toISOString(),
  };
}

export function applySaveProduct(state: DukaVaultState, product: Product): DukaVaultState {
  const exists = state.products.some((p) => p.id === product.id);
  return {
    ...state,
    products: exists
      ? state.products.map((p) => (p.id === product.id ? product : p))
      : [product, ...state.products],
    deletedProductIds: (state.deletedProductIds ?? []).filter((id) => id !== product.id),
    syncQueue: queued(state, 'PRODUCT_SAVED', `${exists ? 'Updated' : 'Added'} ${product.name}`, product.id, product.updatedAt),
  };
}

export function applyDeleteProduct(state: DukaVaultState, productId: string): DukaVaultState {
  const target = state.products.find((p) => p.id === productId);
  if (!target) return state;
  return {
    ...state,
    products: state.products.filter((p) => p.id !== productId),
    deletedProductIds: Array.from(new Set([...(state.deletedProductIds ?? []), productId])),
    syncQueue: queued(state, 'PRODUCT_DELETED', `Removed ${target.name}`, productId, new Date().toISOString()),
  };
}

export function applyStockAdjustment(
  state: DukaVaultState,
  productId: string,
  delta: number
): DukaVaultState {
  const target = state.products.find((p) => p.id === productId);
  if (!target) return state;
  const stock = Math.max(0, target.stock + delta);
  if (stock === target.stock) return state;
  const now = new Date().toISOString();
  return {
    ...state,
    products: state.products.map((p) => (p.id === productId ? { ...p, stock, updatedAt: now } : p)),
    syncQueue: queued(state, 'STOCK_ADJUSTED', `Stock ${delta > 0 ? `+${delta}` : delta} for ${target.name}`, productId, now),
  };
}

export function applySettings(
  state: DukaVaultState,
  patch: Partial<ShopSettings>
): DukaVaultState {
  const touchesProfile = Object.keys(patch).some((k) => k !== 'simulateOffline');
  return {
    ...state,
    settings: { ...state.settings, ...patch },
    syncQueue: touchesProfile
      ? queued(state, 'SETTINGS_UPDATED', 'Updated shop profile', 'settings', new Date().toISOString())
      : state.syncQueue,
  };
}

export function applyCategoryChange(
  state: DukaVaultState,
  categories: string[],
  renamedCategory?: { from: string; to: string }
): DukaVaultState {
  const products = renamedCategory
    ? state.products.map((product) =>
        product.category === renamedCategory.from
          ? { ...product, category: renamedCategory.to, updatedAt: new Date().toISOString() }
          : product
      )
    : state.products;
  return applySettings(
    { ...state, products },
    { categories: Array.from(new Set(categories.map((category) => category.trim()).filter(Boolean))) }
  );
}
