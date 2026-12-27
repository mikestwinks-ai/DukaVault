import React, { useRef, useState } from 'react';
import { X, MessageCircle, Copy, Check, CheckCircle2, ImageDown } from 'lucide-react';
import { toPng } from 'html-to-image';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Directory, Filesystem } from '@capacitor/filesystem';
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

interface ReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { state, showToast } = useStore();
  const [copied, setCopied] = useState(false);
  const [sharingImage, setSharingImage] = useState(false);
  const receiptRef = useRef<HTMLDivElement | null>(null);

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

  const handleShareImage = async () => {
    if (!receiptRef.current) return;
    setSharingImage(true);
    try {
      const dataUrl = await toPng(receiptRef.current, {
        backgroundColor: '#ffffff',
        pixelRatio: 3,
        cacheBust: true,
      });
      const fileName = `dukavault-${sale.receiptNo.toLowerCase()}.png`;
      if (Capacitor.isNativePlatform()) {
        const base64 = dataUrl.split(',')[1];
        const { uri } = await Filesystem.writeFile({
          path: fileName,
          data: base64,
          directory: Directory.Cache,
          recursive: true,
        });
        await Share.share({
          title: `Receipt ${sale.receiptNo}`,
          text: `${state.settings.shopName} · ${formatUGX(sale.totalAmount)}`,
          files: [uri],
          dialogTitle: 'Share receipt',
        });
      } else {
        const response = await fetch(dataUrl);
        const blob = await response.blob();
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `Receipt ${sale.receiptNo}`,
            text: `${state.settings.shopName} · ${formatUGX(sale.totalAmount)}`,
            files: [file],
          });
        } else {
          const link = document.createElement('a');
          link.download = fileName;
          link.href = dataUrl;
          link.click();
          showToast('Receipt image downloaded', 'emerald');
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Could not create or share receipt image:', error);
      showToast('Could not share the receipt image. Try again.', 'rose');
    } finally {
      setSharingImage(false);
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

        {/* Thermal paper receipt; the captured element is intentionally independent of the dark app shell. */}
        <div className="p-5 space-y-4">
          <div
            ref={receiptRef}
            className="receipt-paper relative mx-auto w-full max-w-sm bg-white px-6 py-8 text-black shadow-lg"
            style={{ fontFamily: '"Courier New", Courier, monospace' }}
          >
            <div className="text-center pb-4 border-b border-dashed border-slate-400">
              <p className="text-xl font-black uppercase tracking-wide">{state.settings.shopName}</p>
              {state.settings.location && <p className="mt-1 text-xs">{state.settings.location}</p>}
              {state.settings.whatsappNumber && (
                <p className="text-xs">Tel: {state.settings.whatsappNumber}</p>
              )}
              <p className="mt-3 text-xs font-bold">SALES RECEIPT</p>
              <p className="text-xs">Receipt: {sale.receiptNo}</p>
              <p className="text-xs">{formatShortDate(sale.createdAt)} · {formatTime(sale.createdAt)}</p>
            </div>

            <div className="py-4 space-y-3">
              {sale.items.map((item) => (
                <div
                  key={`${item.productId}-${item.name}`}
                  className="flex items-start justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold leading-snug">{item.name}</p>
                    <p className="text-xs tabular-nums">
                      {item.quantity} × {formatUGX(item.unitPrice)}
                    </p>
                  </div>
                  <span className="tabular-nums font-bold shrink-0">
                    {formatUGX(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-dashed border-slate-400 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-bold">{sale.paymentMethod === 'Credit' ? 'TOTAL ON CREDIT' : 'TOTAL PAID'}</span>
                <span className="tabular-nums text-lg font-black">
                  {formatUGX(sale.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs">
                <span>Payment</span>
                <span className="rounded border border-black px-2 py-0.5 font-bold uppercase">
                  {sale.paymentMethod}
                </span>
              </div>
              {sale.customerName && (
                <div className="flex items-center justify-between text-xs gap-2">
                  <span>Customer</span>
                  <span className="font-bold text-right">{sale.customerName}</span>
                </div>
              )}
            </div>
            <div className="pt-5 text-center border-t border-dashed border-slate-400 mt-4">
              <p className="text-xs font-bold">THANK YOU FOR SHOPPING WITH US</p>
              <p className="mt-2 text-[10px] text-slate-600">Powered by DukaVault</p>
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
          <button
            type="button"
            onClick={() => void handleShareImage()}
            disabled={sharingImage}
            className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 border border-slate-700 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <ImageDown className="w-4 h-4 text-emerald-400" />
            <span>{sharingImage ? 'Preparing image...' : 'Share Receipt Image'}</span>
          </button>
          <p className="text-center text-[11px] text-slate-500">
            Saved locally on this device{sale.synced ? ' · Synced' : ' · Pending sync'}
          </p>
        </div>
      </div>
    </div>
  );
};
