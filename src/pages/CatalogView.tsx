import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageCircle,
  MapPin,
  Link2,
  Check,
  ArrowLeft,
  ExternalLink,
  Search,
} from 'lucide-react';
import { openExternalLink, publicShopUrl } from '../lib/external';
import { useStore } from '../context/StoreContext';
import type { Product, ProductCategory, ShopSettings } from '../types/store';
import { fetchPublicShop, type PublicShopCatalog } from '../lib/publicShops';
import {
  buildWhatsAppUrl,
  copyToClipboard,
  createCatalogOrderText,
  formatUGX,
  getAvailabilityLabel,
} from '../utils/format';
import { ProductImage } from '../components/ProductImage';

interface CatalogViewProps {
  standalone?: boolean;
  merchantId?: string;
  onExitStandalone?: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  standalone = false,
  merchantId,
  onExitStandalone,
}) => {
  const { state, showToast, authUser } = useStore();
  const [publicCatalog, setPublicCatalog] = useState<PublicShopCatalog | null>(null);
  const [publicCatalogLoading, setPublicCatalogLoading] = useState(Boolean(merchantId));
  const [publicCatalogError, setPublicCatalogError] = useState<string | null>(null);
  const products: Array<Pick<
    Product,
    'id' | 'sku' | 'name' | 'category' | 'sellingPrice' | 'stock' | 'lowStockThreshold' | 'imageUrl' | 'description'
  >> = publicCatalog?.products ?? (
    standalone && merchantId ? [] : state.products
  );
  const settings: ShopSettings = publicCatalog
    ? {
        ...state.settings,
        shopName: publicCatalog.shopName,
        location: publicCatalog.location,
        tagline: publicCatalog.tagline,
        whatsappNumber: publicCatalog.whatsappNumber,
        categories: publicCatalog.categories,
      }
    : state.settings;

  useEffect(() => {
    if (!merchantId) {
      setPublicCatalogLoading(false);
      return;
    }
    let active = true;
    setPublicCatalogLoading(true);
    setPublicCatalogError(null);
    fetchPublicShop(merchantId)
      .then((catalog) => {
        if (!active) return;
        setPublicCatalog(catalog);
        if (!catalog) setPublicCatalogError('This public shop could not be found.');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPublicCatalogError(
          error instanceof Error ? error.message : 'Could not load this public catalog.'
        );
      })
      .finally(() => {
        if (active) setPublicCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [merchantId]);

  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const categories = useMemo(() => {
    const present = new Set<ProductCategory>([
      ...settings.categories,
      ...products.map((product) => product.category),
    ]);
    return ['All' as const, ...Array.from(present)];
  }, [products, settings.categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (category === 'All' ? true : p.category === category))
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      // Show in-stock items first so buyers immediately see what's available
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  }, [products, category, query]);

  const inStockCount = products.filter((p) => p.stock > 0).length;

  if (standalone && merchantId && publicCatalogLoading) {
    return <div className="min-h-screen bg-[#0F172A] p-8 text-center text-slate-300">Loading public shop...</div>;
  }
  if (standalone && merchantId && publicCatalogError) {
    return (
      <div className="min-h-screen bg-[#0F172A] p-8 flex flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold text-slate-100">{publicCatalogError}</p>
        {onExitStandalone && (
          <button type="button" onClick={onExitStandalone} className="text-sm text-emerald-300">
            Return to DukaVault
          </button>
        )}
      </div>
    );
  }

  const handleCopyShopLink = async () => {
    const url = publicShopUrl(settings.publicShopSlug);
    if (!url) {
      showToast(
        settings.publicShopSlug
          ? 'Set VITE_PUBLIC_WEB_URL in the native build configuration first.'
          : 'Set a public shop slug in Settings first.',
        'amber'
      );
      return;
    }
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      showToast(
        authUser
          ? 'Public catalog link copied.'
          : 'Link copied. Link an account online to publish the public catalog.',
        authUser ? 'emerald' : 'amber'
      );
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  return (
    <div className={`${standalone ? 'min-h-screen bg-[#0F172A] px-4 pt-[calc(1.5rem+var(--sat))] pb-[calc(1.5rem+var(--sab))] sm:px-6' : 'pb-24 md:pb-8'} animate-fade-in`}>
      <div className={`${standalone ? 'max-w-5xl mx-auto' : ''} space-y-6`}>
        {/* Storefront Banner */}
        <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{settings.location}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400 font-medium tabular-nums">
                  {inStockCount} items ready today
                </span>
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                {settings.shopName}
              </h1>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                {settings.tagline}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {!standalone && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyShopLink}
                    className="min-h-[42px] inline-flex items-center gap-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied link</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copy Shop Link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.history.pushState({}, '', `/shop/${encodeURIComponent(settings.publicShopSlug)}`);
                      window.dispatchEvent(new PopStateEvent('popstate'));
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-semibold text-emerald-300 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Preview shop</span>
                  </button>
                </>
              )}
              {standalone && onExitStandalone && (
                <button
                  type="button"
                  onClick={onExitStandalone}
                  className="min-h-[42px] inline-flex items-center gap-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Shop Admin</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Lightweight Search & Category Filter */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Browse catalog items..."
              className="w-full min-h-[44px] rounded-xl bg-[#1E293B] border border-slate-700/60 focus:border-emerald-500 focus:outline-none pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* Storefront Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((product) => {
            const label = getAvailabilityLabel(product);
            const isOut = product.stock <= 0;
            const isLow = product.stock > 0 && product.stock <= product.lowStockThreshold;
            const waUrl = buildWhatsAppUrl(
              settings.whatsappNumber,
              createCatalogOrderText(product, settings)
            );

            return (
              <article
                key={product.id}
                className="rounded-2xl bg-[#1E293B] border border-slate-700/50 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    category={product.category}
                    className={`w-full h-full object-cover ${isOut ? 'opacity-50 grayscale' : ''}`}
                  />
                  <span
                    className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-lg backdrop-blur-sm border ${
                      isOut
                        ? 'bg-rose-500/90 text-white border-rose-400/50'
                        : isLow
                        ? 'bg-amber-500/95 text-slate-950 border-amber-300/60'
                        : 'bg-emerald-500/90 text-slate-950 border-emerald-300/50'
                    }`}
                  >
                    {label}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">
                      {product.category}
                    </p>
                    <h2 className="mt-1 text-base font-bold text-slate-100 leading-snug">
                      {product.name}
                    </h2>
                    {product.description && (
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed line-clamp-2">
                        {product.description}
                      </p>
                    )}
                    <p className="mt-3 font-mono tabular-nums text-lg font-bold text-emerald-400">
                      {formatUGX(product.sellingPrice)}
                    </p>
                  </div>

                  {isOut ? (
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hi ${settings.shopName}, please let me know when ${product.name} is back in stock!`
                      )}
                      target="_blank"
                      onClick={openExternalLink}
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-slate-400" />
                      <span>Ask When Restocked</span>
                    </a>
                  ) : (
                    <a
                      href={waUrl}
                      target="_blank"
                      onClick={openExternalLink}
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Order on WhatsApp</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Minimal Footer */}
        <footer className="pt-4 pb-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {settings.shopName} · {settings.location}
          </span>
          <span>Live availability powered by DukaVault</span>
        </footer>
      </div>
    </div>
  );
};
