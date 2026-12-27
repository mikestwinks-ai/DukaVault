import React, { useState } from 'react';
import { X, MessageCircle, Copy, Check, CheckCircle2 } from 'lucide-react';
import { openExternalLink } from '../lib/external';
import { useStore } from '../context/StoreContext';
import type { Sale } from '../types/store';
import {
  buildWhatsAppUrl,
  copyToClipboard,
  createReceiptText,
  formatShortDate,
  formatTime,
  formatUGX,
} from '../utils/format';
import { PaymentBadge } from './PaymentBadge';

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { state, showToast } = useStore();
  const [copied, setCopied] = useState(false);

  if (!sale) return null;

  const receiptText = createReceiptText(sale, state.settings);
  const waUrl = buildWhatsAppUrl(sale.customerPhone ?? '', receiptText);

  const handleCopy = async () => {
    const ok = await copyToClipboard(receiptText);
    if (ok) {
      setCopied(true);
      showToast('Receipt copied to clipboard', 'emerald');
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="overlay-safe fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#1E293B] border border-slate-700/80 shadow-2xl overflow-hidden animate-sheet-up sm:animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-700/60 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Digital Receipt</h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                {sale.receiptNo} · {formatShortDate(sale.createdAt)} · {formatTime(sale.createdAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 -mt-1 text-slate-400 hover:text-slate-100 cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable-style Dark Receipt Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-[#0F172A] border border-dashed border-slate-700 p-4 space-y-3">
            <div className="text-center pb-3 border-b border-slate-800">
              <p className="text-sm font-bold text-slate-100">{state.settings.shopName}</p>
              <p className="text-xs text-slate-400 mt-0.5">{state.settings.location}</p>
            </div>

            <div className="space-y-2">
              {sale.items.map((item) => (
                <div
                  key={`${item.productId}-${item.name}`}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-100 font-medium leading-snug">{item.name}</p>
                    <p className="text-xs text-slate-400 font-mono tabular-nums">
                      {item.quantity} × {formatUGX(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-slate-100 font-semibold shrink-0">
                    {formatUGX(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-300">{sale.paymentMethod === 'Credit' ? 'Total on Credit' : 'Total Paid'}</span>
                <span className="font-mono tabular-nums text-xl font-bold text-emerald-400">
                  {formatUGX(sale.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-400">Payment Method</span>
                <PaymentBadge method={sale.paymentMethod} compact />
              </div>
              {sale.customerName && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Customer</span>
                  <span className="text-slate-200 font-medium">{sale.customerName}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Shop Profit (Private)</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  +{formatUGX(sale.profit)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              onClick={openExternalLink}
              rel="noopener noreferrer"
              className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
          <p className="text-center text-[11px] text-slate-500">
            Saved locally on this device{sale.synced ? ' · Synced' : ' · Pending sync'}
          </p>
        </div>
      </div>
    </div>
  );
};
