import React, { useState } from 'react';
import { Check, Store } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const PRESETS = [
  {
    id: 'general',
    name: 'General / Diversified Shop',
    categories: ['Groceries', 'Household', 'Beverages', 'Personal Care', 'Other'],
  },
  {
    id: 'fashion',
    name: 'Fashion & Boutique',
    categories: ['Apparel', 'Footwear', 'Bags', 'Accessories', 'Jewelry'],
  },
  {
    id: 'electronics',
    name: 'Electronics & Gadgets',
    categories: ['Phones', 'Accessories', 'Audio', 'Computers', 'Appliances'],
  },
  {
    id: 'beauty',
    name: 'Cosmetics & Beauty',
    categories: ['Skincare', 'Makeup', 'Hair Care', 'Fragrance', 'Beauty Tools'],
  },
] as const;

export const SetupView: React.FC = () => {
  const { state, updateSettings, showToast } = useStore();
  const [shopName, setShopName] = useState(state.settings.shopName === 'My Shop' ? '' : state.settings.shopName);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const finish = async (categories: string[]) => {
    setSaving(true);
    const name = shopName.trim() || 'My Shop';
    const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shop';
    const slug = `${slugBase}-${Math.random().toString(36).slice(2, 7)}`;
    const saved = await updateSettings({
      shopName: name,
      categories,
      publicShopSlug: state.settings.publicShopSlug || slug,
      onboardingCompleted: true,
    });
    setSaving(false);
    if (!saved) return;
    showToast(categories.length ? 'Your shop is ready to use offline' : 'Your empty shop is ready offline', 'emerald');
  };

  return (
    <div className="min-h-screen bg-[#0F172A] px-4 py-10 sm:px-6 flex items-center justify-center">
      <section className="w-full max-w-2xl rounded-3xl bg-[#1E293B] border border-slate-700/60 p-5 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-emerald-300 font-semibold">Offline-first · No account required</p>
            <h1 className="text-2xl font-bold text-slate-100">Set up your shop</h1>
          </div>
        </div>
        <p className="text-sm text-slate-300">
          Start selling immediately. Your inventory and sales stay on this device until you choose to link an account.
        </p>
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">Shop name</label>
          <input
            type="text"
            value={shopName}
            onChange={(event) => setShopName(event.target.value)}
            placeholder="e.g. Amina's General Store"
            className="w-full min-h-[44px] rounded-xl bg-[#0F172A] border border-slate-700 focus:border-emerald-500 focus:outline-none px-3.5 text-sm text-slate-100"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPreset(preset.id)}
              className={`text-left rounded-xl p-4 border transition-colors ${
                selectedPreset === preset.id
                  ? 'bg-emerald-500/10 border-emerald-400/60'
                  : 'bg-[#0F172A] border-slate-700 hover:border-slate-500'
              }`}
            >
              <span className="flex items-center justify-between gap-2 text-sm font-bold text-slate-100">
                {preset.name}
                {selectedPreset === preset.id && <Check className="w-4 h-4 text-emerald-400" />}
              </span>
              <span className="mt-1 block text-xs text-slate-400">{preset.categories.join(' · ')}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void finish([])}
            className="min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold disabled:opacity-50"
          >
            Start empty
          </button>
          <button
            type="button"
            disabled={!selectedPreset || saving}
            onClick={() => {
              const preset = PRESETS.find((item) => item.id === selectedPreset);
              if (preset) void finish([...preset.categories]);
            }}
            className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold disabled:opacity-50"
          >
            {saving ? 'Setting up...' : 'Continue with preset'}
          </button>
        </div>
      </section>
    </div>
  );
};
