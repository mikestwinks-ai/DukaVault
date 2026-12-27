import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Share2,
  Check,
  Pencil,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, ProductCategory } from '../types/store';
import {
  copyToClipboard,
  createShareCardText,
  formatUGX,
  getAvailabilityLabel,
} from '../utils/format';
import { ProductFormModal } from '../components/ProductFormModal';
import { ProductImage } from '../components/ProductImage';

interface InventoryViewProps {
  initialFilter?: string;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ initialFilter }) => {
  const { state, adjustStock, showToast } = useStore();
  const { products, settings } = state;
  const categories: Array<'All' | ProductCategory> = [
    'All',
    ...Array.from(new Set([...settings.categories, ...products.map((product) => product.category)])),
  ];

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>(
    initialFilter === 'low' ? 'low' : initialFilter === 'out' ? 'out' : 'all'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ product?: Product } | null>(null);

  useEffect(() => {
    if (initialFilter === 'low') setStockFilter('low');
    else if (initialFilter === 'out') setStockFilter('out');
  }, [initialFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (stockFilter === 'low' && p.stock > p.lowStockThreshold) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, query, category, stockFilter]);

  const openAddModal = () => setEditing({});
  const openEditModal = (product: Product) => setEditing({ product });

  const handleShareCard = async (product: Product) => {
    const text = createShareCardText(product, settings);
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(product.id);
      showToast(`Share card copied for ${product.name}`, 'emerald');
      window.setTimeout(() => setCopiedId((prev) => (prev === product.id ? null : prev)), 2200);
    } else {
      showToast('Could not copy automatically — please try again', 'amber');
    }
  };

  const stockValue = products.reduce((sum, p) => sum + p.stock * p.sellingPrice, 0);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400 tabular-nums">
            {products.length} products
            <span aria-hidden="true"> · </span>
            {totalUnits} units on hand
            <span aria-hidden="true"> · </span>
            Retail value {formatUGX(stockValue)}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Inventory Manager
          </h1>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold px-5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by item name, SKU, or category..."
              className="w-full min-h-[44px] rounded-xl bg-[#1E293B] border border-slate-700/70 focus:border-emerald-500/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1E293B] border border-slate-700/60 shrink-0 self-start sm:self-auto">
            {[
              { id: 'all' as const, label: 'All Stock' },
              { id: 'low' as const, label: 'Low Stock' },
              { id: 'out' as const, label: 'Sold Out' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStockFilter(opt.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  stockFilter === opt.id
                    ? 'bg-slate-700 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Rail */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                category === cat
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-[#1E293B] text-slate-400 border-slate-700/50 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-200">No matching products found</p>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing your filters or add a new item to your shop inventory.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setStockFilter('all');
            }}
            className="mt-4 min-h-[40px] px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((product) => {
            const unitProfit = product.sellingPrice - product.costPrice;
            const isOut = product.stock <= 0;
            const isLow = product.stock > 0 && product.stock <= product.lowStockThreshold;
            const isCopied = copiedId === product.id;

            return (
              <article
                key={product.id}
                className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-4 flex flex-col justify-between gap-4 hover:border-slate-600/80 transition-colors"
              >
                <div className="flex gap-3.5">
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-700/60 bg-slate-900">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      category={product.category}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-100 leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="p-1.5 -mt-1 -mr-1.5 text-slate-400 hover:text-slate-100 rounded-lg hover:bg-slate-700/70 transition-colors shrink-0 cursor-pointer"
                        aria-label={`Edit ${product.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      <span className="font-mono text-slate-400">{product.sku}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{product.category}</span>
                    </p>
                    <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
                      <span className="font-mono tabular-nums text-sm font-bold text-slate-100">
                        {formatUGX(product.sellingPrice)}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        Cost {formatUGX(product.costPrice)}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono tabular-nums text-[11px] font-medium text-emerald-400">
                      +{formatUGX(unitProfit)} margin/unit
                    </p>
                  </div>
                </div>

                {/* Stock Controls & 1-Tap Social Share */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-700/50">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStock(product.id, -1)}
                      disabled={product.stock <= 0}
                      className="h-9 w-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-slate-200 transition-colors cursor-pointer"
                      aria-label={`Decrease stock for ${product.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={`min-w-[74px] text-center text-xs font-bold px-2 py-1.5 rounded-lg tabular-nums border ${
                        isOut
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                          : isLow
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25'
                      }`}
                    >
                      {isOut ? '0 · Out' : `${product.stock} in stock`}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustStock(product.id, 1)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
                      aria-label={`Increase stock for ${product.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleShareCard(product)}
                    className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      isCopied
                        ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                    title={`Copy share card (${getAvailabilityLabel(product)})`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editing && (
        <ProductFormModal
          key={editing.product?.id ?? 'new'}
          product={editing.product}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};
