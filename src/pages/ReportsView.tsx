import React, { useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod } from '../types/store';
import { copyToClipboard, formatUGX, getCreditBalance } from '../utils/format';

type Period = 'today' | 'week' | 'month' | 'year' | 'custom';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'MTN MoMo', 'Airtel Money', 'Credit'];

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startForPeriod(period: Exclude<Period, 'custom'>, now: Date): Date {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === 'week') {
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
  } else if (period === 'month') {
    start.setDate(1);
  } else if (period === 'year') {
    start.setMonth(0, 1);
  }
  return start;
}

export const ReportsView: React.FC = () => {
  const { state, showToast } = useStore();
  const [period, setPeriod] = useState<Period>('today');
  const [customFrom, setCustomFrom] = useState(localDateString(new Date()));
  const [customTo, setCustomTo] = useState(localDateString(new Date()));
  const [sharing, setSharing] = useState(false);

  const { from, to } = useMemo(() => {
    if (period === 'custom') {
      return {
        from: new Date(`${customFrom}T00:00:00`),
        to: new Date(`${customTo}T23:59:59.999`),
      };
    }
    const today = new Date();
    return {
      from: startForPeriod(period, today),
      to: today,
    };
  }, [period, customFrom, customTo]);

  const reportSales = useMemo(
    () =>
      state.sales.filter((sale) => {
        const timestamp = new Date(sale.createdAt).getTime();
        return timestamp >= from.getTime() && timestamp <= to.getTime();
      }),
    [state.sales, from, to]
  );
  const revenue = reportSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const profit = reportSales.reduce((sum, sale) => sum + sale.profit, 0);
  const payments = PAYMENT_METHODS.map((method) => ({
    method,
    amount: reportSales
      .filter((sale) => sale.paymentMethod === method)
      .reduce((sum, sale) => sum + sale.totalAmount, 0),
  }));
  const topProducts = useMemo(() => {
    const quantities = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const sale of reportSales) {
      for (const item of sale.items) {
        const existing = quantities.get(item.productId) ?? {
          name: item.name,
          quantity: 0,
          revenue: 0,
        };
        existing.quantity += item.quantity;
        existing.revenue += item.unitPrice * item.quantity;
        quantities.set(item.productId, existing);
      }
    }
    return Array.from(quantities.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [reportSales]);

  const lowStock = state.products.filter(
    (product) => product.stock > 0 && product.stock <= product.lowStockThreshold
  );
  const outOfStock = state.products.filter((product) => product.stock === 0);
  const deadStock = state.products.filter((product) => {
    if (product.stock <= 0) return false;
    const lastSoldAt = state.sales
      .flatMap((sale) => sale.items.map((item) => ({ sale, item })))
      .filter(({ item }) => item.productId === product.id)
      .reduce((last, entry) => Math.max(last, new Date(entry.sale.createdAt).getTime()), 0);
    return !lastSoldAt || lastSoldAt < Date.now() - 90 * 24 * 60 * 60 * 1000;
  });

  const rangeLabel = `${from.toLocaleDateString('en-UG')} – ${to.toLocaleDateString('en-UG')}`;
  const reportText = [
    `${state.settings.shopName} · Owner Report`,
    rangeLabel,
    '',
    `Revenue: ${formatUGX(revenue)}`,
    `Profit: ${formatUGX(profit)}`,
    `Sales: ${reportSales.length}`,
    '',
    'Payments:',
    ...payments.map(({ method, amount }) => `  ${method}: ${formatUGX(amount)}`),
    '',
    'Top products:',
    ...(topProducts.length
      ? topProducts.map((product, index) => `  ${index + 1}. ${product.name} — ${product.quantity} sold`)
      : ['  No sales in this period']),
    '',
    `Low stock: ${lowStock.length} · Out of stock: ${outOfStock.length} · Dead stock (90+ days): ${deadStock.length}`,
    `Unpaid customer credit: ${formatUGX(
      state.credits.reduce((sum, credit) => sum + getCreditBalance(credit), 0)
    )}`,
    '',
    'Generated with DukaVault',
  ].join('\n');

  const shareReport = async () => {
    setSharing(true);
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: `${state.settings.shopName} owner report`,
          text: reportText,
          dialogTitle: 'Share owner report',
        });
      } else if (navigator.share) {
        await navigator.share({ title: `${state.settings.shopName} owner report`, text: reportText });
      } else if (await copyToClipboard(reportText)) {
        showToast('Owner report copied to clipboard', 'emerald');
      } else {
        throw new Error('Sharing is not available on this device.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Could not share owner report:', error);
      showToast('Could not share the owner report.', 'rose');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">{rangeLabel}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-100">Business Reports</h1>
        </div>
        <button
          type="button"
          onClick={() => void shareReport()}
          disabled={sharing}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 px-4 text-sm font-bold text-slate-950"
        >
          <Share2 className="w-4 h-4" />
          {sharing ? 'Preparing...' : 'Share Owner Report'}
        </button>
      </div>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {([
            ['today', 'Today'],
            ['week', 'This Week'],
            ['month', 'This Month'],
            ['year', 'This Year'],
            ['custom', 'Custom Range'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPeriod(id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold ${
                period === id
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-400">
              From
              <input
                type="date"
                value={customFrom}
                max={customTo}
                onChange={(event) => setCustomFrom(event.target.value)}
                className="mt-1 w-full min-h-[40px] rounded-lg bg-[#0F172A] border border-slate-700 px-3 text-sm text-slate-100"
              />
            </label>
            <label className="text-xs text-slate-400">
              To
              <input
                type="date"
                value={customTo}
                min={customFrom}
                onChange={(event) => setCustomTo(event.target.value)}
                className="mt-1 w-full min-h-[40px] rounded-lg bg-[#0F172A] border border-slate-700 px-3 text-sm text-slate-100"
              />
            </label>
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Metric label="Total Revenue" value={formatUGX(revenue)} />
        <Metric label="Total Profit" value={formatUGX(profit)} positive />
      </div>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5">
        <h2 className="font-bold text-slate-100">Payment Method Breakdown</h2>
        <div className="mt-3 divide-y divide-slate-700/50">
          {payments.map(({ method, amount }) => (
            <div key={method} className="py-2.5 flex justify-between gap-3 text-sm">
              <span className="text-slate-300">{method}</span>
              <span className="font-mono text-slate-100">{formatUGX(amount)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5">
        <h2 className="font-bold text-slate-100">Top-Selling Products</h2>
        {topProducts.length ? (
          <ol className="mt-3 space-y-2">
            {topProducts.map((product, index) => (
              <li key={product.name} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-300">{index + 1}. {product.name}</span>
                <span className="font-mono text-slate-100">{product.quantity} sold</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-2 text-sm text-slate-400">No sales in this period.</p>}
      </section>

      <section className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-5">
        <h2 className="font-bold text-slate-100">Low / Dead Stock</h2>
        <p className="mt-1 text-xs text-slate-400">
          Dead stock means an item with stock remaining and no sale in the last 90 days.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <StockCount label="Low" count={lowStock.length} />
          <StockCount label="Out" count={outOfStock.length} />
          <StockCount label="Dead" count={deadStock.length} />
        </div>
        {[...lowStock, ...outOfStock, ...deadStock].length > 0 && (
          <ul className="mt-3 divide-y divide-slate-700/50">
            {[...lowStock, ...outOfStock, ...deadStock]
              .filter((product, index, all) => all.findIndex((item) => item.id === product.id) === index)
              .slice(0, 12)
              .map((product) => (
                <li key={product.id} className="py-2 flex justify-between gap-3 text-xs">
                  <span className="text-slate-300">{product.name}</span>
                  <span className="text-slate-400">{product.stock} left</span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: string; positive?: boolean }> = ({
  label,
  value,
  positive = false,
}) => (
  <div className="rounded-2xl bg-[#1E293B] border border-slate-700/60 p-4">
    <p className="text-xs text-slate-400">{label}</p>
    <p className={`mt-2 font-mono text-lg font-bold ${positive ? 'text-emerald-400' : 'text-slate-100'}`}>
      {value}
    </p>
  </div>
);

const StockCount: React.FC<{ label: string; count: number }> = ({ label, count }) => (
  <div className="rounded-lg bg-[#0F172A] p-3 text-center">
    <p className="text-xs text-slate-400">{label}</p>
    <p className="mt-1 text-lg font-bold text-slate-100">{count}</p>
  </div>
);
