'use client';

import React from 'react';

interface StoreSettingsTabProps {
  storeNameInput: string;
  setStoreNameInput: (v: string) => void;
  slugInput: string;
  setSlugInput: (v: string) => void;
  momoNetworkInput: string;
  setMomoNetworkInput: (v: string) => void;
  momoNumberInput: string;
  setMomoNumberInput: (v: string) => void;
  handleSettingsSave: (e: React.FormEvent) => void;
  settingsLoading: boolean;
  settingsSuccess: boolean;
  settingsError: string | null;
  agentEmail?: string;
}

export default function StoreSettingsTab({
  storeNameInput,
  setStoreNameInput,
  slugInput,
  setSlugInput,
  momoNetworkInput,
  setMomoNetworkInput,
  momoNumberInput,
  setMomoNumberInput,
  handleSettingsSave,
  settingsLoading,
  settingsSuccess,
  settingsError,
  agentEmail
}: StoreSettingsTabProps) {
  return (
    <div className="space-y-6 max-w-xl">
      <div className="space-y-2">
        <h3 className="text-lg font-bold text-content-primary">
          Store & account settings
        </h3>
        <p className="text-content-secondary text-sm leading-relaxed font-normal">
          Update your public shop name, custom storefront link URL, and mobile money payout account.
        </p>
      </div>

      <form onSubmit={handleSettingsSave} className="space-y-5">
        {/* Shop Name */}
        <div className="border border-border-standard p-4 space-y-3 bg-slate-50">
          <label className="block text-sm font-bold text-content-primary">
            Shop / Business Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={storeNameInput}
            onChange={(e) => setStoreNameInput(e.target.value)}
            placeholder="e.g. ERICHECK GH"
            className="w-full bg-surface border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none"
          />
          <p className="text-sm text-content-secondary">
            Displayed on your public storefront header, browser title, and customer receipts.
          </p>
        </div>

        {/* Storefront Slug */}
        <div className="border border-border-standard p-4 space-y-3 bg-slate-50">
          <label className="block text-sm font-bold text-content-primary">
            Storefront Web Address (Slug) <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center">
            <span className="bg-slate-200 border border-r-0 border-slate-200 px-3 py-2 text-xs text-content-secondary select-none">
              /checker/s/
            </span>
            <input
              type="text"
              required
              value={slugInput}
              onChange={(e) => setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
              placeholder="ericheck-gh"
              className="flex-grow bg-surface border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none"
            />
          </div>
          <p className="text-sm text-content-secondary">
            Lowercase letters, numbers, and hyphens only. Changing this changes your shareable link.
          </p>
        </div>

        {/* Mobile Money Details */}
        <div className="border border-border-standard p-4 space-y-4 bg-slate-50">
          <div>
            <h4 className="text-xs font-bold text-content-primary mb-1">
              Mobile money payout account
            </h4>
            <p className="text-sm text-content-secondary">
              The MoMo account where your withdrawal earnings will be disbursed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-content-primary mb-1">
                Network provider <span className="text-red-500">*</span>
              </label>
              <select
                value={momoNetworkInput}
                onChange={(e) => setMomoNetworkInput(e.target.value)}
                className="w-full bg-surface border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none"
              >
                <option value="MTN">MTN mobile money</option>
                <option value="Telecel">Telecel Cash (Vodafone)</option>
                <option value="AT">AT Money (AirtelTigo)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-content-primary mb-1">
                MoMo number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={momoNumberInput}
                onChange={(e) => setMomoNumberInput(e.target.value)}
                placeholder="024XXXXXXX"
                className="w-full bg-surface border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Registered Email (Read-Only) */}
        <div className="border border-border-standard p-4 bg-slate-50 flex justify-between items-center">
          <div>
            <span className="block text-xs font-bold text-content-primary">
              Account email address
            </span>
            <span className="text-sm text-content-secondary">
              Used for account login and withdrawal notifications
            </span>
          </div>
          <span className="text-xs text-content-secondary font-bold">
            {agentEmail || '—'}
          </span>
        </div>

        {/* Feedback Messages */}
        {settingsSuccess && (
          <div className="p-3 bg-brand-emerald/10 border border-brand-emerald/20 text-brand-emerald font-bold rounded-lg text-xs tracking-wide">
            Store settings updated successfully!
          </div>
        )}

        {settingsError && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-600 font-bold rounded-lg text-xs">
            {settingsError}
          </div>
        )}

        {/* Save Button */}
        <button
          type="submit"
          disabled={settingsLoading}
          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-6 rounded-full font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {settingsLoading ? 'Saving changes...' : 'Save settings'}
        </button>
      </form>
    </div>
  );
}
