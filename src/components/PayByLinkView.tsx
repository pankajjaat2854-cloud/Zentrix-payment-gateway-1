import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import type { LiveLogEntry, PayLinkRecord, TransactionStatus } from '../types/gateway';
import { formatInr, generateOrderId, validatePayLinkInput } from '../utils/gatewayLogic';

interface PayByLinkViewProps {
  activeTab: 'create' | 'logs';
  onTabChange: (tab: 'create' | 'logs') => void;
  payLinks: PayLinkRecord[];
  liveLogs: LiveLogEntry[];
  onCreatePayLink: (input: {
    orderId: string;
    amountInr: number;
    customerMobile: string;
    remark: string;
  }) => Promise<PayLinkRecord>;
  onSimulateStatus: (payLink: PayLinkRecord, status: TransactionStatus) => Promise<void>;
}

export function PayByLinkView({
  activeTab,
  onTabChange,
  payLinks,
  liveLogs,
  onCreatePayLink,
  onSimulateStatus,
}: PayByLinkViewProps) {
  const [orderId, setOrderId] = useState(() => generateOrderId());
  const [amount, setAmount] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [remark, setRemark] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [updatingLinkId, setUpdatingLinkId] = useState<string | null>(null);
  const [latestLink, setLatestLink] = useState<PayLinkRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [logQuery, setLogQuery] = useState('');
  const [logEventFilter, setLogEventFilter] = useState<string>('ALL');

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard failures in restricted headless environments
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePayLinkInput({ orderId, amount, customerMobile, remark });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setCreating(true);
    try {
      const created = await onCreatePayLink({
        orderId: orderId.trim(),
        amountInr: Math.round(Number(amount) * 100) / 100,
        customerMobile: customerMobile.replace(/\D/g, ''),
        remark: remark.trim(),
      });
      setLatestLink(created);
      setOrderId(generateOrderId());
      setAmount('');
      setCustomerMobile('');
      setRemark('');
    } catch (submitErr) {
      setFormError(
        submitErr instanceof Error ? submitErr.message : 'Unable to generate PayLink.',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (link: PayLinkRecord, status: TransactionStatus) => {
    setUpdatingLinkId(link.id);
    try {
      await onSimulateStatus(link, status);
    } finally {
      setUpdatingLinkId(null);
    }
  };

  const filteredLogs = liveLogs.filter((entry) => {
    const matchesEvent = logEventFilter === 'ALL' || entry.event === logEventFilter;
    const q = logQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.orderId.toLowerCase().includes(q) ||
      entry.message.toLowerCase().includes(q);
    return matchesEvent && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Pay by Link</h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate instant UPI PayLinks and monitor real-time checkout events.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => onTabChange('create')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'create'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create PayLink
          </button>
          <button
            type="button"
            onClick={() => onTabChange('logs')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'logs'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Live Logs ({liveLogs.length})
          </button>
        </div>
      </div>

      {activeTab === 'create' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create PayLink Form */}
          <section className="lg:col-span-6 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 pb-4 border-b border-slate-100">
              Create PayLink
            </h2>

            <form onSubmit={handleSubmit} className="pt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="paylink-order-id" className="text-xs font-medium text-slate-700">
                    Order ID
                  </label>
                  <button
                    type="button"
                    onClick={() => setOrderId(generateOrderId())}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Auto-generate</span>
                  </button>
                </div>
                <input
                  id="paylink-order-id"
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="ZPG-123456"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="paylink-amount" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Amount (₹)
                </label>
                <input
                  id="paylink-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="499"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="paylink-mobile" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Customer Mobile
                </label>
                <input
                  id="paylink-mobile"
                  type="tel"
                  maxLength={10}
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="paylink-remark" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Remark
                </label>
                <input
                  id="paylink-remark"
                  type="text"
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Telegram VIP subscription"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 px-3.5 py-2.5 rounded-xl">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={creating}
                className="w-full min-h-[48px] rounded-xl zpg-blue-gradient text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-900/15 hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                <Link2 className="w-4 h-4" />
                <span>{creating ? 'Generating PayLink...' : 'Generate PayLink'}</span>
              </button>
            </form>
          </section>

          {/* Latest Generated Link & Active Links */}
          <section className="lg:col-span-6 space-y-5">
            {latestLink && (
              <div className="rounded-2xl zpg-blue-gradient text-white p-5 sm:p-6 space-y-3 shadow-md shadow-blue-900/15">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-blue-100">
                    PayLink Ready · {latestLink.orderId}
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {formatInr(latestLink.amountInr)}
                  </span>
                </div>
                <div className="rounded-xl bg-white/15 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <code className="text-xs font-mono text-white truncate">{latestLink.url}</code>
                  <button
                    type="button"
                    onClick={() => handleCopy(latestLink.id, latestLink.url)}
                    className="min-h-[34px] px-3 rounded-lg bg-white text-blue-900 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                  >
                    {copiedId === latestLink.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6">
              <h2 className="text-base font-semibold text-slate-900 pb-4 border-b border-slate-100">
                Recent PayLinks
              </h2>
              {payLinks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No PayLinks generated yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {payLinks.slice(0, 6).map((link) => (
                    <li key={link.id} className="py-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {link.remark}
                          </p>
                          <p className="text-xs font-mono text-slate-500 truncate">
                            {link.orderId} · {link.customerMobile}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-slate-900 tabular-nums">
                            {formatInr(link.amountInr)}
                          </p>
                          <p
                            className={`text-xs font-medium inline-flex items-center gap-1 ${
                              link.status === 'success'
                                ? 'text-emerald-700'
                                : link.status === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {link.status === 'success' && <CheckCircle2 className="w-3 h-3" />}
                            {link.status === 'pending' && <Clock className="w-3 h-3" />}
                            {link.status === 'failed' && <XCircle className="w-3 h-3" />}
                            <span className="capitalize">{link.status}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(link.id, link.url)}
                          className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === link.id ? 'Link Copied' : 'Copy URL'}</span>
                        </button>

                        {link.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={updatingLinkId === link.id}
                              onClick={() => handleStatusChange(link, 'success')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium transition-colors disabled:opacity-60"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              disabled={updatingLinkId === link.id}
                              onClick={() => handleStatusChange(link, 'failed')}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition-colors disabled:opacity-60"
                            >
                              Mark Failed
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* Live Logs Panel */
        <section className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={logQuery}
                onChange={(e) => setLogQuery(e.target.value)}
                placeholder="Search Order ID or event message..."
                aria-label="Search live logs"
                className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
              {['ALL', 'CREATED', 'SUCCESS', 'PENDING', 'FAILED'].map((ev) => (
                <button
                  key={ev}
                  type="button"
                  onClick={() => setLogEventFilter(ev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    logEventFilter === ev
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ev === 'ALL' ? 'All Events' : ev}
                </button>
              ))}
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {liveLogs.length === 0 ? 'No logs recorded yet.' : 'No log entries match your filter.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredLogs.map((entry) => (
                <li
                  key={entry.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-700">
                        {entry.orderId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          entry.event === 'SUCCESS'
                            ? 'text-emerald-700'
                            : entry.event === 'FAILED'
                              ? 'text-rose-700'
                              : entry.event === 'PENDING'
                                ? 'text-amber-700'
                                : 'text-blue-700'
                        }`}
                      >
                        {entry.event}
                      </span>
                    </div>
                    <p className="text-sm text-slate-800">{entry.message}</p>
                  </div>

                  <div className="sm:text-right shrink-0 tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatInr(entry.amountInr)}
                    </p>
                    <p className="text-xs font-mono text-slate-500">
                      {new Date(entry.timestamp).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
