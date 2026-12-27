import React, { useRef, useState } from 'react';
import { Banknote, Smartphone, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { CreditAccount, RepaymentMethod } from '../types/store';
import { formatUGX, getCreditBalance } from '../utils/format';

const REPAYMENT_METHODS: Array<{
  id: RepaymentMethod;
  label: string;
  icon: typeof Banknote;
}> = [
  { id: 'Cash', label: 'Cash', icon: Banknote },
  { id: 'MTN MoMo', label: 'MTN MoMo', icon: Smartphone },
  { id: 'Airtel Money', label: 'Airtel Money', icon: Smartphone },
];

interface RepaymentModalProps {
  credit: CreditAccount;
  onClose: () => void;
}

export const RepaymentModal: React.FC<RepaymentModalProps> = ({ credit, onClose }) => {
  const { recordCreditPayment } = useStore();
  const [payAmount, setPayAmount] = useState(() => String(getCreditBalance(credit)));
  const [payMethod, setPayMethod] = useState<RepaymentMethod>('MTN MoMo');
  const [payNote, setPayNote] = useState('');
  const savingRef = useRef(false);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.round(Number(payAmount) || 0);
    if (numeric <= 0 || savingRef.current) return;
    savingRef.current = true;
    const saved = await recordCreditPayment(credit.id, numeric, payMethod, payNote);
    savingRef.current = false;
    if (saved) onClose();
  };

  return (
        <div
          className="overlay-safe fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-sm sm:p-4 animate-fade-in"
          onClick={() => onClose()}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#1E293B] border border-slate-700/80 shadow-2xl p-5 animate-sheet-up sm:animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100">Record Repayment</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {credit.customerName} · Balance{' '}
                  <span className="font-mono font-semibold text-amber-400">
                    {formatUGX(getCreditBalance(credit))}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onClose()}
                className="p-2 -mr-2 -mt-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Amount Paid (UGX)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setPayAmount(String(Math.round(getCreditBalance(credit) / 2)))
                      }
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPayAmount(String(getCreditBalance(credit)))
                      }
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
                    >
                      Full
                    </button>
                  </div>
                </div>
                <input
                  required
                  type="number"
                  min="1"
                  max={getCreditBalance(credit)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-base font-mono font-bold tabular-nums text-slate-100"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Received Via</p>
                <div className="grid grid-cols-3 gap-2">
                  {REPAYMENT_METHODS.map((m) => {
                    const Icon = m.icon;
                    const active = payMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPayMethod(m.id)}
                        className={`min-h-[42px] px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-[#0F172A] border-slate-700 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{m.label.replace(' Money', '')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Note / Reference (optional)
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="e.g. MoMo ID or partial deposit"
                  className="w-full min-h-[42px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                Save Payment
              </button>
            </form>
          </div>
        </div>
  );
};
