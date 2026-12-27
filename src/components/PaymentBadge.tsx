import React from 'react';
import { Banknote, Smartphone, BookOpenCheck } from 'lucide-react';
import type { PaymentMethod } from '../types/store';

interface PaymentBadgeProps {
  method: PaymentMethod;
  compact?: boolean;
}

export const PaymentBadge: React.FC<PaymentBadgeProps> = ({ method, compact = false }) => {
  switch (method) {
    case 'Cash':
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium text-emerald-300 bg-emerald-500/12 border border-emerald-500/25 rounded-md whitespace-nowrap shrink-0 ${
            compact ? 'text-[11px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'
          }`}
        >
          <Banknote className="w-3 h-3 shrink-0" />
          <span>Cash</span>
        </span>
      );
    case 'MTN MoMo':
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium text-amber-300 bg-amber-500/12 border border-amber-500/25 rounded-md whitespace-nowrap shrink-0 ${
            compact ? 'text-[11px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'
          }`}
        >
          <Smartphone className="w-3 h-3 shrink-0" />
          <span>MTN MoMo</span>
        </span>
      );
    case 'Airtel Money':
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium text-rose-300 bg-rose-500/12 border border-rose-500/25 rounded-md whitespace-nowrap shrink-0 ${
            compact ? 'text-[11px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'
          }`}
        >
          <Smartphone className="w-3 h-3 shrink-0" />
          <span>Airtel Money</span>
        </span>
      );
    case 'Credit':
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium text-amber-200 bg-amber-500/18 border border-amber-400/35 rounded-md whitespace-nowrap shrink-0 ${
            compact ? 'text-[11px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'
          }`}
        >
          <BookOpenCheck className="w-3 h-3 shrink-0" />
          <span>Credit</span>
        </span>
      );
  }
};
