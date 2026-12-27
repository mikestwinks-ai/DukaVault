import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Banknote,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { openExternalLink } from '../lib/external';
import { useStore } from '../context/StoreContext';
import type { CreditAccount } from '../types/store';
import {
  buildWhatsAppUrl,
  createCreditReminderText,
  formatShortDate,
  formatUGX,
  getCreditBalance,
  getDaysUntilDue,
  isCreditOverdue,
} from '../utils/format';
import { RepaymentModal } from '../components/RepaymentModal';
import { PaymentBadge } from '../components/PaymentBadge';

export const CreditBookView: React.FC = () => {
  const { state } = useStore();
  const { credits, settings } = state;

  const [filter, setFilter] = useState<'active' | 'overdue' | 'settled'>('active');
  const [expandedId, setExpandedId] = useState<string | null>(credits[0]?.id ?? null);
  const [payingCredit, setPayingCredit] = useState<CreditAccount | null>(null);

  const totalOutstanding = credits.reduce((sum, c) => sum + getCreditBalance(c), 0);
  const overdueCount = credits.filter(isCreditOverdue).length;
  const totalCollected = credits.reduce((sum, c) => sum + c.amountPaid, 0);

  const filtered = useMemo(() => {
    const list = credits.filter((c) => {
      const bal = getCreditBalance(c);
      if (filter === 'active') return bal > 0;
      if (filter === 'overdue') return isCreditOverdue(c);
      return bal === 0;
    });
    return [...list].sort((a, b) => {
      if (filter === 'settled') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      return getDaysUntilDue(a.dueDate) - getDaysUntilDue(b.dueDate);
    });
  }, [credits, filter]);

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Header */}
      <div>
        <p className="text-xs font-medium text-slate-400">
          Track pending chits, partial repayments &amp; reminders
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
          Customer Credit Book
        </h1>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-400">Total Owed</p>
          <p className="mt-1 font-mono tabular-nums text-sm sm:text-lg font-bold text-amber-400">
            {formatUGX(totalOutstanding)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-400">Overdue</p>
          <p
            className={`mt-1 font-mono tabular-nums text-sm sm:text-lg font-bold ${
              overdueCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {overdueCount} {overdueCount === 1 ? 'chit' : 'chits'}
          </p>
        </div>
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-slate-400">Collected</p>
          <p className="mt-1 font-mono tabular-nums text-sm sm:text-lg font-bold text-emerald-400">
            {formatUGX(totalCollected)}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#1E293B] border border-slate-700/60 w-full sm:w-fit">
        {[
          { id: 'active' as const, label: `Active (${credits.filter((c) => getCreditBalance(c) > 0).length})` },
          { id: 'overdue' as const, label: `Overdue (${overdueCount})` },
          { id: 'settled' as const, label: `Paid (${credits.filter((c) => getCreditBalance(c) === 0).length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`flex-1 sm:flex-none min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-slate-700 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ledger List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#1E293B] border border-slate-700/50 px-6 py-12 text-center">
          <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
          <p className="mt-2.5 text-sm font-semibold text-slate-200">
            {filter === 'overdue'
              ? 'No overdue balances'
              : filter === 'settled'
              ? 'No settled chits yet'
              : 'Everyone is paid up!'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Credit sales recorded in Quick Sale appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((credit) => {
            const balance = getCreditBalance(credit);
            const overdue = isCreditOverdue(credit);
            const daysLeft = getDaysUntilDue(credit.dueDate);
            const expanded = expandedId === credit.id;
            const progressPct =
              credit.totalOwed > 0
                ? Math.min(100, Math.round((credit.amountPaid / credit.totalOwed) * 100))
                : 0;
            const reminderText = createCreditReminderText(credit, settings);
            const waUrl = buildWhatsAppUrl(credit.customerPhone, reminderText);

            return (
              <article
                key={credit.id}
                className={`rounded-2xl bg-[#1E293B] border transition-colors overflow-hidden ${
                  overdue
                    ? 'border-rose-500/40'
                    : balance === 0
                    ? 'border-emerald-500/30'
                    : 'border-slate-700/60'
                }`}
              >
                {/* Header Row */}
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : credit.id)}
                  className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-3 hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-slate-100">
                        {credit.customerName}
                      </h3>
                      {balance === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Paid</span>
                        </span>
                      ) : overdue ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 border border-rose-500/30 tabular-nums">
                          <AlertCircle className="w-3 h-3" />
                          <span>{Math.abs(daysLeft)}d overdue</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>
                            {daysLeft === 0 ? 'Due today' : `Due in ${daysLeft}d`}
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                      {credit.customerPhone || 'No phone saved'}
                      <span aria-hidden="true"> · </span>
                      <span className="font-sans">
                        Due {formatShortDate(credit.dueDate)}
                      </span>
                    </p>

                    {/* Repayment progress */}
                    <div className="mt-3 max-w-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 tabular-nums">
                        <span>Paid {formatUGX(credit.amountPaid)}</span>
                        <span>of {formatUGX(credit.totalOwed)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            balance === 0 ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">Balance</p>
                      <p
                        className={`font-mono tabular-nums text-base sm:text-lg font-bold ${
                          balance === 0
                            ? 'text-emerald-400'
                            : overdue
                            ? 'text-rose-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {formatUGX(balance)}
                      </p>
                    </div>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Expandable Detail */}
                {expanded && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-700/50 space-y-4 bg-slate-900/35 animate-fade-in">
                    {/* Items Purchased */}
                    <div>
                      <p className="text-xs font-semibold text-slate-300 mb-2">
                        Items on Credit
                      </p>
                      <div className="space-y-1.5">
                        {credit.items.map((item, idx) => (
                          <div
                            key={`${item.productId}-${idx}`}
                            className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#0F172A] px-3 py-2 border border-slate-800"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-medium text-slate-100">
                                {item.name} ×{item.quantity}
                              </span>
                              <span className="ml-2 font-mono text-slate-500">
                                {item.receiptNo} · {formatShortDate(item.saleDate)}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums font-semibold text-slate-200 shrink-0">
                              {formatUGX(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Payment History */}
                    <div>
                      <p className="text-xs font-semibold text-slate-300 mb-2">
                        Payment History
                      </p>
                      {credit.payments.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">
                          No repayments recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {credit.payments.map((pay) => (
                            <div
                              key={pay.id}
                              className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#0F172A] px-3 py-2 border border-slate-800"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <PaymentBadge method={pay.method} compact />
                                <span className="text-slate-400">
                                  {formatShortDate(pay.paidAt)}
                                  {pay.note ? ` · ${pay.note}` : ''}
                                </span>
                              </div>
                              <span className="font-mono tabular-nums font-bold text-emerald-400 shrink-0">
                                +{formatUGX(pay.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    {balance > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setPayingCredit(credit)}
                          className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Banknote className="w-4 h-4" />
                          <span>Record Payment</span>
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          onClick={openExternalLink}
                          rel="noopener noreferrer"
                          className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-emerald-400" />
                          <span>Send WhatsApp Reminder</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {payingCredit && (
        <RepaymentModal
          key={payingCredit.id}
          credit={payingCredit}
          onClose={() => setPayingCredit(null)}
        />
      )}
    </div>
  );
};
