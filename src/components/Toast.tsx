import React from 'react';
import { CheckCircle2, CloudOff, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-[calc(5rem+var(--sab))] md:bottom-[calc(1.5rem+var(--sab))] left-4 right-4 md:left-auto md:right-6 z-50 flex flex-col gap-2 pointer-events-none items-center md:items-end"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'emerald' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.tone === 'amber' ? (
            <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
          ) : toast.tone === 'rose' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-slate-300 shrink-0" />
          );

        const border =
          toast.tone === 'emerald'
            ? 'border-emerald-500/30'
            : toast.tone === 'amber'
            ? 'border-amber-500/35'
            : toast.tone === 'rose'
            ? 'border-rose-500/35'
            : 'border-slate-700';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 max-w-sm w-full md:w-auto rounded-xl bg-[#1E293B] border ${border} px-4 py-3 text-sm font-medium text-slate-100 shadow-2xl animate-slide-up`}
          >
            {icon}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-100 p-1 -mr-1 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
