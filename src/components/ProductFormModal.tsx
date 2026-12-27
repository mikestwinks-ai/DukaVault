import React, { useRef, useState } from 'react';
import { X, Upload, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { Product, ProductCategory } from '../types/store';
import { formatUGX } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductFormState {
  id?: string;
  name: string;
  sku: string;
  category: ProductCategory;
  costPrice: string;
  sellingPrice: string;
  stock: string;
  lowStockThreshold: string;
  description: string;
  imageUrl: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  category: 'Footwear',
  costPrice: '',
  sellingPrice: '',
  stock: '5',
  lowStockThreshold: '3',
  description: '',
  imageUrl: '',
};

function toFormState(product?: Product): ProductFormState {
  if (!product) return EMPTY_FORM;
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    costPrice: String(product.costPrice),
    sellingPrice: String(product.sellingPrice),
    stock: String(product.stock),
    lowStockThreshold: String(product.lowStockThreshold),
    description: product.description ?? '',
    imageUrl: product.imageUrl ?? '',
  };
}

interface ProductFormModalProps {
  product?: Product;
  onClose: () => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({ product, onClose }) => {
  const { state, saveProduct, deleteProduct } = useStore();
  const categories = Array.from(
    new Set([...state.settings.categories, ...(product ? [product.category] : [])])
  );
  const [form, setForm] = useState<ProductFormState>(() =>
    product ? toFormState(product) : { ...EMPTY_FORM, category: categories[0] ?? 'General' }
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formProfit = (Number(form.sellingPrice) || 0) - (Number(form.costPrice) || 0);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Compress to max 480px square JPEG so IndexedDB stays fast offline
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setForm((prev) => ({ ...prev, imageUrl: compressed }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const costPrice = Math.max(0, Math.round(Number(form.costPrice) || 0));
    const sellingPrice = Math.max(0, Math.round(Number(form.sellingPrice) || 0));
    const stock = Math.max(0, Math.round(Number(form.stock) || 0));
    const lowStockThreshold = Math.max(1, Math.round(Number(form.lowStockThreshold) || 2));

    const saved = await saveProduct({
      id: form.id,
      name: form.name,
      sku: form.sku,
      category: form.category,
      costPrice,
      sellingPrice,
      stock,
      lowStockThreshold,
      description: form.description.trim() || undefined,
      imageUrl: form.imageUrl || undefined,
    });
    if (saved) onClose();
  };

  return (
        <div
          className="overlay-safe fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm sm:p-4 animate-fade-in"
          onClick={() => onClose()}
        >
          <div
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#1E293B] border border-slate-700/80 shadow-2xl animate-sheet-up sm:animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-[#1E293B] border-b border-slate-700/60">
              <h2 className="text-lg font-bold text-slate-100">
                {form.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => onClose()}
                className="p-2 -mr-2 text-slate-400 hover:text-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {/* Image Upload */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-700 bg-slate-900">
                  <ProductImage
                    src={form.imageUrl}
                    alt={form.name || 'Product preview'}
                    category={form.category}
                  />
                </div>
                <div className="flex-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-100 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{form.imageUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                    {form.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, imageUrl: '' }))}
                        className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Compressed locally for instant offline loading.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Item Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. CloudCourt Sage Sneakers"
                  className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3 text-sm text-slate-100"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    SKU (optional)
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                    placeholder="Auto-generated"
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Cost Price (UGX) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="100"
                    value={form.costPrice}
                    onChange={(e) => setForm((p) => ({ ...p, costPrice: e.target.value }))}
                    placeholder="45000"
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono tabular-nums text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Selling Price (UGX) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="100"
                    value={form.sellingPrice}
                    onChange={(e) => setForm((p) => ({ ...p, sellingPrice: e.target.value }))}
                    placeholder="75000"
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono tabular-nums text-slate-100"
                  />
                </div>
              </div>

              {form.sellingPrice && (
                <div className="rounded-xl bg-[#0F172A] border border-slate-700/60 px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Estimated profit per unit</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      formProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formProfit >= 0 ? '+' : ''}
                    {formatUGX(formProfit)}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Stock Quantity *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono tabular-nums text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Low-Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.lowStockThreshold}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, lowStockThreshold: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm font-mono tabular-nums text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Short Description (for Catalog &amp; Share Card)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Sizes, colors, battery life, or delivery note..."
                  className="w-full rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-sm text-slate-100 resize-none"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                {form.id && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-rose-400 text-sm font-semibold px-4 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                )}
                {form.id && confirmDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct(form.id!);
                      onClose();
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold px-4 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold px-5 cursor-pointer transition-colors"
                >
                  {form.id ? 'Save Changes' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
  );
};
