import React from 'react';
import { CheckCircle2, Lock, Settings2, Trash2 } from 'lucide-react';
import type { FamAppPublicConfig } from '../types/gateway';

interface CashierSettingsViewProps {
  config: FamAppPublicConfig;
  onOpenPopup: () => void;
  onDisconnect: () => Promise<void>;
}

export function CashierSettingsView({
  config,
  onOpenPopup,
  onDisconnect,
}: CashierSettingsViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Cashier Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure FamApp Connect to verify incoming UPI settlements directly via your FamApp Gmail alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl zpg-blue-gradient text-white flex items-center justify-center shrink-0">
                <Settings2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">FamApp Connect</h2>
                <p className="text-xs text-slate-500">
                  {config.configured
                    ? 'Connected and encrypting credentials server-side'
                    : 'Not connected yet'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenPopup}
              className="min-h-[44px] px-4 py-2 rounded-xl zpg-blue-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap self-start sm:self-auto"
            >
              {config.configured ? 'Edit FamApp Connect' : 'Open FamApp Connect'}
            </button>
          </div>

          {config.configured ? (
            <div className="space-y-4">
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Connection Status</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Connected</span>
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Merchant UPI ID</span>
                  <span data-testid="famapp-upi-display" className="font-mono font-semibold text-slate-900">
                    {config.upiId}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500">FamApp Gmail ID</span>
                  <span className="text-slate-900">{config.famAppGmail}</span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-500">Gmail App Password</span>
                  <span className="font-mono text-slate-700">{config.maskedPassword}</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {config.updatedAt
                    ? `Updated ${new Date(config.updatedAt).toLocaleString('en-IN')}`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="min-h-[40px] px-3.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="py-6 text-center space-y-3">
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Add your FamApp UPI ID, FamApp-linked Gmail address, and a 16-character Gmail App Password to enable automated payment verification.
              </p>
              <button
                type="button"
                onClick={onOpenPopup}
                className="min-h-[44px] px-5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-semibold transition-colors"
              >
                Configure FamApp Connect
              </button>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="w-4 h-4 text-blue-600" />
            <span>Credential Protection</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Your Gmail App Password is encrypted on the server using AES-256-GCM before storage and is never stored in plain text or browser localStorage. Only a masked tail reference is shown in the dashboard.
          </p>
        </section>
      </div>
    </div>
  );
}
