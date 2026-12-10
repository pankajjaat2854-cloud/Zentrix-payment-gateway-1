import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import type { FamAppPublicConfig } from '../types/gateway';
import { isValidEmail, isValidUpiId } from '../utils/gatewayLogic';

interface FamAppConnectModalProps {
  open: boolean;
  onClose: () => void;
  config: FamAppPublicConfig;
  onSave: (input: {
    upiId: string;
    famAppGmail: string;
    appPassword: string;
  }) => Promise<void>;
}

export function FamAppConnectModal({
  open,
  onClose,
  config,
  onSave,
}: FamAppConnectModalProps) {
  const [upiId, setUpiId] = useState('');
  const [famAppGmail, setFamAppGmail] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setUpiId(config.upiId || '');
      setFamAppGmail(config.famAppGmail || '');
      setAppPassword('');
      setShowPassword(false);
      setError(null);
    }
  }, [open, config]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUpiId(upiId)) {
      setError('Enter a valid UPI ID (for example: merchant@fam).');
      return;
    }
    if (!isValidEmail(famAppGmail)) {
      setError('Enter a valid FamApp-linked Gmail address.');
      return;
    }
    if (!config.configured && appPassword.trim().length < 8) {
      setError('Enter your 16-character Gmail App Password.');
      return;
    }
    if (appPassword.trim().length > 0 && appPassword.trim().length < 8) {
      setError('Gmail App Password must be at least 8 characters.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        upiId: upiId.trim(),
        famAppGmail: famAppGmail.trim(),
        appPassword: appPassword.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save FamApp settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="famapp-modal-title"
        className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="famapp-modal-title" className="text-lg font-bold text-slate-900">
              FamApp Connect
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cashier Settings · Link your UPI ID and FamApp Gmail credentials
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close FamApp Connect"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="famapp-upi" className="block text-xs font-medium text-slate-700 mb-1.5">
              UPI ID
            </label>
            <input
              id="famapp-upi"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="merchant@fam"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="famapp-gmail" className="block text-xs font-medium text-slate-700 mb-1.5">
              FamApp-linked Gmail ID
            </label>
            <input
              id="famapp-gmail"
              type="email"
              value={famAppGmail}
              onChange={(e) => setFamAppGmail(e.target.value)}
              placeholder="famapp.alerts@gmail.com"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="famapp-app-password" className="block text-xs font-medium text-slate-700 mb-1.5">
              Gmail App Password
            </label>
            <div className="relative">
              <input
                id="famapp-app-password"
                type={showPassword ? 'text' : 'password'}
                value={appPassword}
                onChange={(e) => setAppPassword(e.target.value)}
                autoComplete="new-password"
                placeholder={
                  config.configured
                    ? `Saved (${config.maskedPassword}) — enter new to update`
                    : 'xxxx xxxx xxxx xxxx'
                }
                className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide Gmail App Password' : 'Show Gmail App Password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-blue-600 shrink-0" />
              <span>Encrypted on the server with AES-256-GCM; never saved in browser storage.</span>
            </p>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[46px] rounded-xl zpg-blue-gradient text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-blue-900/15 disabled:opacity-60 transition-opacity"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{saving ? 'Encrypting & Saving...' : 'Save'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
