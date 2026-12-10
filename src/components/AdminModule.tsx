import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, LogOut, ShieldCheck, X } from 'lucide-react';
import type { AdminOverview, AdminStatusResponse } from '../types/gateway';
import { isValidEmail } from '../utils/gatewayLogic';

interface AdminLoginModalProps {
  open: boolean;
  onClose: () => void;
  getStatus: () => Promise<AdminStatusResponse>;
  onVerifyUid: () => Promise<void>;
  onClaim: (email: string, password: string) => Promise<void>;
  onLogin: (email: string, password: string) => Promise<void>;
}

export function AdminLoginModal({
  open,
  onClose,
  getStatus,
  onVerifyUid,
  onClaim,
  onLogin,
}: AdminLoginModalProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPassword('');
    setConfirmPassword('');
    getStatus()
      .then((res) => setStatus(res))
      .catch(() =>
        setStatus({ adminUidConfigured: false, envConfigured: false, claimed: false }),
      );
  }, [open, getStatus]);

  if (!open) return null;

  const isUidMode = Boolean(status?.adminUidConfigured);
  const isFirstRunSetup = Boolean(
    status && !status.adminUidConfigured && !status.envConfigured && !status.claimed,
  );

  const handleVerifyUid = async () => {
    setError(null);
    setLoading(true);
    try {
      await onVerifyUid();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'UID verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (isFirstRunSetup) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (isFirstRunSetup) {
        await onClaim(email.trim(), password);
      } else {
        await onLogin(email.trim(), password);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-auth-title"
        className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl zpg-blue-gradient text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="admin-auth-title" className="text-lg font-bold text-slate-900">
                {isUidMode
                  ? 'Verify Admin Access'
                  : isFirstRunSetup
                    ? 'Configure Admin Access'
                    : 'Admin Login'}
              </h2>
              <p className="text-xs text-slate-500">
                {isUidMode
                  ? 'Verifies your signed-in account UID against server ADMIN_UID.'
                  : isFirstRunSetup
                    ? 'First-time setup: claim administrator credentials on the server.'
                    : 'Server-verified administrator sign in'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin login"
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isUidMode ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
              Your current Firebase session token will be verified by the backend server against the <code className="font-mono text-blue-700">ADMIN_UID</code> secret.
            </p>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 px-3.5 py-2.5 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleVerifyUid}
              className="w-full min-h-[46px] rounded-xl zpg-blue-gradient text-white text-sm font-semibold shadow-md shadow-blue-900/15 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Verify Admin Session'}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@zentrixpay.in"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFirstRunSetup ? 'Minimum 8 characters' : 'Enter admin password'}
                  className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isFirstRunSetup && (
              <div>
                <label htmlFor="admin-confirm" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm"
                  type={showPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter admin password"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 px-3.5 py-2.5 rounded-xl">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl zpg-blue-gradient text-white text-sm font-semibold shadow-md shadow-blue-900/15 disabled:opacity-60"
            >
              {loading
                ? 'Verifying...'
                : isFirstRunSetup
                  ? 'Save & Sign In'
                  : 'Sign In'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface AdminDashboardViewProps {
  overview: AdminOverview | null;
  onLogout: () => void;
}

export function AdminDashboardView({ overview, onLogout }: AdminDashboardViewProps) {
  if (!overview) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200/80 p-8 text-center text-sm text-slate-500">
        Loading administrator overview...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Admin Console
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Signed in as {overview.adminEmail}
            {overview.adminUid ? ` · UID ${overview.adminUid}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-2 self-start"
        >
          <LogOut className="w-4 h-4" />
          <span>Lock Admin Session</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <p className="text-xs text-slate-500">FamApp Connected Accounts</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {overview.famAppConfiguredMerchants}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <p className="text-xs text-slate-500">Credential Encryption</p>
          <p className="text-lg font-bold text-emerald-700 mt-1">
            AES-256-GCM (Server Memory Only)
          </p>
        </div>
      </div>

      <section className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
          Configured FamApp Connections
        </h2>
        {overview.configuredCredentials.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No FamApp credentials configured in this server session.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">User UID</th>
                  <th className="py-3 pr-4">UPI ID</th>
                  <th className="py-3 pr-4">FamApp Gmail</th>
                  <th className="py-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {overview.configuredCredentials.map((item) => (
                  <tr key={item.uid}>
                    <td className="py-3.5 pr-4 font-mono text-xs text-slate-700">
                      {item.uid}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-blue-700">
                      {item.upiId}
                    </td>
                    <td className="py-3.5 pr-4 text-slate-700">{item.famAppGmail}</td>
                    <td className="py-3.5 text-right text-xs text-slate-500 tabular-nums">
                      {new Date(item.updatedAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
