import React from 'react';
import {
  TrendingUp,
  Wallet,
  BookOpenCheck,
  AlertTriangle,
  Plus,
  ChevronRight,
  ArrowUpRight,
  Store,
  Clock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  formatUGX,
  formatCompactUGX,
  getCreditBalance,
  isCreditOverdue,
  isSameDay,
  formatTime,
  formatShortDate,
} from '../utils/format';
import type { AppTab, Sale } from '../types/store';
import { PaymentBadge } from '../components/PaymentBadge';
import { ProductImage } from '../components/ProductImage';

interface DashboardViewProps {
  onNavigate: (tab: AppTab, options?: { filter?: string }) => void;
  onViewReceipt: (sale: Sale) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onViewReceipt,
}) => {
  const { state } = useStore();
  const { products, sales, credits, settings } = state;

  const todaySales = sales.filter((s) => isSameDay(s.createdAt));
  const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);
  const todayProfit = todaySales.reduce((sum, s) => sum + s.profit, 0);
  const marginPct = todayRevenue > 0 ? Math.round((todayProfit / todayRevenue) * 100) : 0;

  const unpaidCredits = credits.filter((c) => getCreditBalance(c) > 0);
  const totalUnpaidCredit = unpaidCredits.reduce((sum, c) => sum + getCreditBalance(c), 0);
  const overdueCount = unpaidCredits.filter(isCreditOverdue).length;

  const lowStockProducts = products.filter((p) => p.stock <= p.lowStockThreshold);
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;

  // Payment breakdown for today's pulse bar
  const cashTotal = todaySales
    .filter((s) => s.paymentMethod === 'Cash')
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const momoTotal = todaySales
    .filter((s) => s.paymentMethod === 'MTN MoMo')
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const airtelTotal = todaySales
    .filter((s) => s.paymentMethod === 'Airtel Money')
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const creditTotal = todaySales
    .filter((s) => s.paymentMethod === 'Credit')
    .reduce((sum, s) => sum + s.totalAmount, 0);

  return (
    <div className="space-y-6 pb-24 md:pb-8 animate-fade-in">
      {/* Greeting & Quick Sale CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-400">
            {new Date().toLocaleDateString('en-UG', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
            <span aria-hidden="true"> · </span>
            {settings.location}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
            Today&apos;s Pulse
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E293B] hover:bg-slate-700 border border-slate-700/80 text-slate-200 text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Store className="w-4 h-4 text-emerald-400" />
            <span>Open Catalog</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 text-sm font-bold px-5 py-2 transition-all shadow-lg shadow-emerald-950/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>New Sale</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Today&apos;s Revenue</span>
            <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="mt-3">
            <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-slate-100 leading-tight">
              {formatCompactUGX(todayRevenue)}
            </p>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {todaySales.length} {todaySales.length === 1 ? 'sale' : 'sales'} recorded
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Total Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="mt-3">
            <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-emerald-400 leading-tight">
              {formatCompactUGX(todayProfit)}
            </p>
            <p className="mt-1 text-xs text-emerald-300/80 tabular-nums">
              {marginPct}% net margin
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('credit')}
          className="text-left rounded-2xl bg-[#1E293B] hover:bg-slate-800/90 border border-slate-700/50 hover:border-amber-500/40 p-4 sm:p-5 flex flex-col justify-between transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Unpaid Credit</span>
            <BookOpenCheck className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <div className="mt-3">
            <p className="font-mono tabular-nums text-lg sm:text-xl font-bold text-amber-400 leading-tight">
              {formatCompactUGX(totalUnpaidCredit)}
            </p>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {unpaidCredits.length} {unpaidCredits.length === 1 ? 'chit' : 'chits'}
              {overdueCount > 0 ? (
                <span className="text-rose-400 font-medium"> · {overdueCount} overdue</span>
              ) : null}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventory', { filter: 'low' })}
          className="text-left rounded-2xl bg-[#1E293B] hover:bg-slate-800/90 border border-slate-700/50 hover:border-rose-500/40 p-4 sm:p-5 flex flex-col justify-between transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">Low-Stock Alerts</span>
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${
                outOfStockCount > 0 ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
          </div>
          <div className="mt-3">
            <p
              className={`font-mono tabular-nums text-lg sm:text-xl font-bold leading-tight ${
                outOfStockCount > 0
                  ? 'text-rose-400'
                  : lowStockProducts.length > 0
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {lowStockProducts.length} {lowStockProducts.length === 1 ? 'item' : 'items'}
            </p>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              {outOfStockCount > 0
                ? `${outOfStockCount} out of stock`
                : lowStockProducts.length > 0
                ? 'Restock soon'
                : 'Stock levels healthy'}
            </p>
          </div>
        </button>
      </div>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-start">
        {/* Recent Transactions Feed */}
        <section className="rounded-2xl bg-[#1E293B] border border-slate-700/50 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
            <div>
              <h2 className="text-base font-bold text-slate-100">Recent Transactions</h2>
              <p className="text-xs text-slate-400">Tap any sale to view or share receipt</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pos')}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Log sale</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {sales.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-slate-300">No sales logged yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Tap New Sale to record your first transaction in seconds.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm px-4 py-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Start Quick Sale</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/40">
              {sales.slice(0, 8).map((sale) => {
                const summary =
                  sale.items.length === 1
                    ? `${sale.items[0].name}${sale.items[0].quantity > 1 ? ` ×${sale.items[0].quantity}` : ''}`
                    : `${sale.items[0].name} + ${sale.items.length - 1} more`;
                return (
                  <button
                    key={sale.id}
                    type="button"
                    onClick={() => onViewReceipt(sale)}
                    className="w-full text-left px-5 py-3.5 hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {summary}
                        </span>
                        <PaymentBadge method={sale.paymentMethod} compact />
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 tabular-nums">
                        <span className="font-mono text-slate-500">{sale.receiptNo}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isSameDay(sale.createdAt)
                            ? formatTime(sale.createdAt)
                            : formatShortDate(sale.createdAt)}
                        </span>
                        {sale.customerName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{sale.customerName}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono tabular-nums text-sm font-bold text-slate-100">
                        {formatUGX(sale.totalAmount)}
                      </p>
                      <p className="mt-0.5 font-mono tabular-nums text-[11px] font-medium text-emerald-400">
                        +{formatUGX(sale.profit)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Channel Breakdown & Alerts */}
        <div className="space-y-5">
          {/* Today's Payment Mix */}
          <section className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-5">
            <h2 className="text-base font-bold text-slate-100">Payment Mix</h2>
            <p className="text-xs text-slate-400 mt-0.5">Today&apos;s takings by channel</p>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Cash', amount: cashTotal, bar: 'bg-emerald-500', text: 'text-emerald-400' },
                { label: 'MTN MoMo', amount: momoTotal, bar: 'bg-amber-400', text: 'text-amber-300' },
                { label: 'Airtel Money', amount: airtelTotal, bar: 'bg-rose-400', text: 'text-rose-300' },
                { label: 'Customer Credit', amount: creditTotal, bar: 'bg-amber-600', text: 'text-amber-200' },
              ].map((channel) => {
                const pct = todayRevenue > 0 ? Math.round((channel.amount / todayRevenue) * 100) : 0;
                return (
                  <div key={channel.label}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-300">{channel.label}</span>
                      <span className={`font-mono tabular-nums font-semibold ${channel.text}`}>
                        {formatUGX(channel.amount)}{' '}
                        <span className="text-slate-500 font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${channel.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Low-Stock Watchlist */}
          <section className="rounded-2xl bg-[#1E293B] border border-slate-700/50 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
              <h2 className="text-base font-bold text-slate-100">Stock Watchlist</h2>
              <button
                type="button"
                onClick={() => onNavigate('inventory', { filter: 'low' })}
                className="text-xs font-semibold text-slate-300 hover:text-emerald-400 inline-flex items-center gap-0.5 cursor-pointer"
              >
                <span>Manage</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {lowStockProducts.length === 0 ? (
              <div className="px-5 py-6 text-xs text-slate-400">
                All products are comfortably above their alert threshold.
              </div>
            ) : (
              <div className="divide-y divide-slate-700/40">
                {lowStockProducts.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate('inventory', { filter: 'low' })}
                    className="w-full text-left px-5 py-3 flex items-center gap-3 hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-700/60">
                      <ProductImage src={item.imageUrl} alt={item.name} category={item.category} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-100 truncate">{item.name}</p>
                      <p className="text-xs text-slate-400 font-mono tabular-nums">{item.sku}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 tabular-nums ${
                        item.stock === 0
                          ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {item.stock === 0 ? 'Sold Out' : `${item.stock} left`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Pending Chits Preview */}
          {overdueCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('credit')}
              className="w-full text-left rounded-2xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/30 p-4 flex items-center gap-3 transition-colors cursor-pointer"
            >
              <Clock className="w-5 h-5 text-rose-400 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-rose-200">
                  {overdueCount} overdue {overdueCount === 1 ? 'chit needs' : 'chits need'} follow-up
                </p>
                <p className="text-xs text-rose-300/80">
                  Open Credit Book to send a polite WhatsApp reminder.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-300 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Prominent Mobile Floating Quick-Sale Button */}
      <button
        type="button"
        onClick={() => onNavigate('pos')}
        className="md:hidden fixed right-4 bottom-[calc(5rem+var(--sab))] z-30 h-14 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-sm shadow-xl shadow-slate-950/60 flex items-center gap-2 transition-transform cursor-pointer"
        aria-label="Log a new sale"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
        <span>Quick Sale</span>
      </button>
    </div>
  );
};
