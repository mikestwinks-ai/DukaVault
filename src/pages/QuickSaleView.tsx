import React, { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  ShoppingCart,
  Trash2,
  Banknote,
  Smartphone,
  BookOpenCheck,
  X,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod, Product, Sale, SaleItem } from '../types/store';
import { formatUGX, getFutureDateISO } from '../utils/format';
import { ProductImage } from '../components/ProductImage';

interface QuickSaleViewProps {
  onSaleCompleted: (sale: Sale) => void;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  icon: typeof Banknote;
  activeClass: string;
}> = [
  {
    id: 'Cash',
    label: 'Cash',
    icon: Banknote,
    activeClass: 'bg-emerald-500/20 border-emerald-400 text-emerald-300',
  },
  {
    id: 'MTN MoMo',
    label: 'MTN MoMo',
    icon: Smartphone,
    activeClass: 'bg-amber-500/20 border-amber-400 text-amber-300',
  },
  {
    id: 'Airtel Money',
    label: 'Airtel Money',
    icon: Smartphone,
    activeClass: 'bg-rose-500/20 border-rose-400 text-rose-300',
  },
  {
    id: 'Credit',
    label: 'Credit (Chit)',
    icon: BookOpenCheck,
    activeClass: 'bg-amber-500/25 border-amber-300 text-amber-200',
  },
];

export const QuickSaleView: React.FC<QuickSaleViewProps> = ({ onSaleCompleted }) => {
  const { state, completeSale, showToast } = useStore();
  const { products } = state;

  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [dueDate, setDueDate] = useState(getFutureDateISO(7));
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, query]);

  const cartItems: SaleItem[] = useMemo(() => {
    const items: SaleItem[] = [];
    for (const [productId, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const product = products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) continue;
      items.push({
        productId: product.id,
        name: product.name,
        quantity: Math.min(qty, product.stock),
        unitPrice: product.sellingPrice,
        unitCost: product.costPrice,
      });
    }
    return items;
  }, [cart, products]);

  const itemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cartItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const totalProfit = cartItems.reduce(
    (sum, i) => sum + (i.unitPrice - i.unitCost) * i.quantity,
    0
  );

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      showToast(`${product.name} is sold out`, 'rose');
      return;
    }
    setCart((prev) => {
      const current = prev[product.id] ?? 0;
      if (current >= product.stock) {
        showToast(`Only ${product.stock} in stock`, 'amber');
        return prev;
      }
      return { ...prev, [product.id]: current + 1 };
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    setCart((prev) => {
      const next = (prev[productId] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      if (next > product.stock) {
        showToast(`Only ${product.stock} in stock`, 'amber');
        return prev;
      }
      return { ...prev, [productId]: next };
    });
  };

  const clearCart = () => {
    setCart({});
    setCustomerName('');
    setCustomerPhone('');
    setPaymentMethod('Cash');
    setDueDate(getFutureDateISO(7));
    setMobileDrawerOpen(false);
  };

  const canComplete =
    cartItems.length > 0 &&
    (paymentMethod !== 'Credit' || (customerName.trim().length > 0 && customerPhone.trim().length > 0 && dueDate.length > 0));

  const handleCheckout = async () => {
    if (!canComplete) {
      if (paymentMethod === 'Credit') {
        showToast('Enter customer name, phone, and due date for credit sales', 'amber');
      }
      return;
    }
    if (savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);
    const sale = await completeSale({
      items: cartItems,
      paymentMethod,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      dueDate: paymentMethod === 'Credit' ? dueDate : undefined,
    });
    savingRef.current = false;
    setIsSaving(false);
    if (!sale) return;
    clearCart();
    onSaleCompleted(sale);
  };

  const renderCheckoutBody = () => (
    <div className="space-y-4">
      {cartItems.length === 0 ? (
        <div className="rounded-xl bg-[#0F172A] border border-dashed border-slate-700 py-8 px-4 text-center">
          <ShoppingCart className="w-6 h-6 text-slate-500 mx-auto" />
          <p className="mt-2 text-sm font-medium text-slate-300">Cart is empty</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Tap any product card to add it to this sale.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {cartItems.map((item) => (
            <div
              key={item.productId}
              className="flex items-center justify-between gap-2 rounded-xl bg-[#0F172A] border border-slate-700/50 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100 truncate">{item.name}</p>
                <p className="text-[11px] font-mono tabular-nums text-slate-400">
                  {formatUGX(item.unitPrice)} each
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateCartQty(item.productId, -1)}
                  className="h-7 w-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  aria-label="Remove one"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-6 text-center text-xs font-bold font-mono tabular-nums text-slate-100">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => updateCartQty(item.productId, 1)}
                  className="h-7 w-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  aria-label="Add one"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Totals */}
      <div className="rounded-xl bg-[#0F172A] border border-slate-700/60 p-3.5 space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Items</span>
          <span className="font-mono tabular-nums text-slate-200">{itemCount}</span>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Estimated Profit</span>
          <span className="font-mono tabular-nums font-semibold text-emerald-400">
            +{formatUGX(totalProfit)}
          </span>
        </div>
        <div className="pt-2 mt-1 border-t border-slate-800 flex items-baseline justify-between">
          <span className="text-sm font-semibold text-slate-200">Total</span>
          <span className="font-mono tabular-nums text-lg font-bold text-slate-100">
            {formatUGX(subtotal)}
          </span>
        </div>
      </div>

      {/* Payment Method Selector */}
      <div>
        <p className="text-xs font-semibold text-slate-300 mb-2">Payment Method</p>
        <div className="grid grid-cols-2 gap-2">
          {PAYMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = paymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaymentMethod(opt.id)}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? opt.activeClass
                    : 'bg-[#0F172A] border-slate-700/70 text-slate-300 hover:border-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Credit Fields */}
      {paymentMethod === 'Credit' && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-3 animate-fade-in">
          <p className="text-xs font-semibold text-amber-300">
            Customer Credit (Chit) Details
          </p>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer full name *"
            className="w-full min-h-[42px] rounded-lg bg-[#0F172A] border border-slate-700 focus:border-amber-400 focus:outline-none px-3 text-sm text-slate-100"
          />
          <input
            type="tel"
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Phone / WhatsApp (e.g. 0772 123 456) *"
            className="w-full min-h-[42px] rounded-lg bg-[#0F172A] border border-slate-700 focus:border-amber-400 focus:outline-none px-3 text-sm font-mono text-slate-100"
          />
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-medium text-amber-200">Due Date *</label>
              <div className="flex items-center gap-1">
                {[3, 7, 14].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDueDate(getFutureDateISO(d))}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    +{d}d
                  </button>
                ))}
              </div>
            </div>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[42px] rounded-lg bg-[#0F172A] border border-slate-700 focus:border-amber-400 focus:outline-none px-3 text-sm text-slate-100"
            />
          </div>
        </div>
      )}

      {/* Optional customer name for Cash/MoMo */}
      {paymentMethod !== 'Credit' && cartItems.length > 0 && (
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Customer name (optional for receipt)"
          className="w-full min-h-[40px] rounded-xl bg-[#0F172A] border border-slate-700/70 focus:border-emerald-500 focus:outline-none px-3.5 text-xs text-slate-100 placeholder:text-slate-500"
        />
      )}

      <button
        type="button"
        onClick={handleCheckout}
        disabled={!canComplete || isSaving}
        className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
        <span>
          {cartItems.length === 0
            ? 'Add items to checkout'
            : paymentMethod === 'Credit'
            ? `Save Credit · ${formatUGX(subtotal)}`
            : `Complete Sale · ${formatUGX(subtotal)}`}
        </span>
      </button>
    </div>
  );

  return (
    <div className="pb-36 lg:pb-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <p className="text-xs font-medium text-slate-400">
            Tap any item to add · Stock deducts automatically
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Quick Sale
          </h1>
        </div>
        {itemCount > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear cart ({itemCount})</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5 items-start">
        {/* Product Grid */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find product fast..."
              className="w-full min-h-[44px] rounded-xl bg-[#1E293B] border border-slate-700/70 focus:border-emerald-500/70 focus:outline-none pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((product) => {
              const inCart = cart[product.id] ?? 0;
              const isOut = product.stock <= 0;
              const remaining = Math.max(0, product.stock - inCart);

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addToCart(product)}
                  disabled={isOut}
                  className={`group text-left rounded-2xl overflow-hidden border transition-all flex flex-col cursor-pointer ${
                    isOut
                      ? 'bg-[#1E293B]/60 border-slate-800 opacity-60 cursor-not-allowed'
                      : inCart > 0
                      ? 'bg-[#1E293B] border-emerald-400 ring-1 ring-emerald-400/40'
                      : 'bg-[#1E293B] border-slate-700/50 hover:border-slate-500 active:scale-[0.98]'
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-900">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      category={product.category}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                    {inCart > 0 && (
                      <span className="absolute top-2 right-2 min-w-[26px] h-[26px] px-1.5 rounded-lg bg-emerald-500 text-slate-950 font-mono text-xs font-extrabold flex items-center justify-center shadow-lg">
                        ×{inCart}
                      </span>
                    )}
                    <span
                      className={`absolute bottom-2 left-2 text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                        isOut
                          ? 'bg-rose-500/90 text-white'
                          : remaining <= product.lowStockThreshold
                          ? 'bg-amber-500/90 text-slate-950'
                          : 'bg-slate-950/75 text-slate-100 backdrop-blur-sm'
                      }`}
                    >
                      {isOut ? 'Sold Out' : `${remaining} left`}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-1">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-100 leading-snug line-clamp-2">
                      {product.name}
                    </h3>
                    <div className="flex items-baseline justify-between gap-1 pt-1">
                      <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-emerald-400">
                        {formatUGX(product.sellingPrice)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Desktop Sticky Checkout Panel */}
        <aside className="hidden lg:block sticky top-20 rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-100">Current Order</h2>
            <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          {renderCheckoutBody()}
        </aside>
      </div>

      {/* Mobile Bottom Cart Drawer Bar */}
      <div className="lg:hidden fixed left-0 right-0 bottom-[calc(4rem+var(--sab))] md:bottom-[var(--sab)] z-30 px-3 pb-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className={`pointer-events-auto w-full min-h-[54px] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xl transition-all cursor-pointer border ${
            itemCount > 0
              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
              : 'bg-[#1E293B] text-slate-200 border-slate-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span className="text-sm font-bold tabular-nums">
              {itemCount === 0
                ? 'Cart empty'
                : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-sm font-extrabold">
              {formatUGX(subtotal)}
            </span>
            <ChevronUp className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Mobile Expanded Checkout Bottom Sheet */}
      {mobileDrawerOpen && (
        <div
          className="overlay-safe lg:hidden fixed inset-0 z-50 flex items-end bg-slate-950/80 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[88vh] overflow-y-auto rounded-t-3xl bg-[#1E293B] border-t border-slate-700 p-5 pb-8 animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-600 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-100">Complete Sale</h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 -mr-2 text-slate-400 hover:text-slate-100 cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCheckoutBody()}
          </div>
        </div>
      )}
    </div>
  );
};
