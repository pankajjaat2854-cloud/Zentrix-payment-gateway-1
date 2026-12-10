import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Search, X, XCircle } from 'lucide-react';
import type { TransactionRecord, TransactionStatus } from '../types/gateway';
import { formatInr } from '../utils/gatewayLogic';

interface TransactionHistoryViewProps {
  transactions: TransactionRecord[];
  onUpdateStatus: (tx: TransactionRecord, status: TransactionStatus) => Promise<void>;
}

export function TransactionHistoryView({
  transactions,
  onUpdateStatus,
}: TransactionHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatus>('all');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
      const matchesQuery =
        !q ||
        tx.orderId.toLowerCase().includes(q) ||
        tx.customerMobile.includes(q) ||
        tx.remark.toLowerCase().includes(q) ||
        (tx.utr && tx.utr.includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [transactions, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
          Transaction History
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Inspect UPI order settlements, customer mobile numbers, UTR references, and gateway charges.
        </p>
      </div>

      <section className="rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Order ID, mobile, UTR, or remark..."
              aria-label="Search transactions"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
            {(['all', 'success', 'pending', 'failed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No transactions found
          </p>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Order ID</th>
                    <th className="py-3 pr-4">Remark</th>
                    <th className="py-3 pr-4">Mobile</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4 text-right">Fee</th>
                    <th className="py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs font-medium text-blue-700">
                        {tx.orderId}
                      </td>
                      <td className="py-3.5 pr-4 text-slate-900 font-medium">
                        {tx.remark}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-600">
                        {tx.customerMobile}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize ${
                            tx.status === 'success'
                              ? 'text-emerald-700'
                              : tx.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                          }`}
                        >
                          {tx.status === 'success' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {tx.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                          {tx.status === 'failed' && <XCircle className="w-3.5 h-3.5" />}
                          <span>{tx.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {formatInr(tx.chargeInr)}
                      </td>
                      <td className="py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatInr(tx.amountInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <ul className="md:hidden divide-y divide-slate-100">
              {filtered.map((tx) => (
                <li key={tx.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="w-full text-left flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.remark}
                      </p>
                      <p className="text-xs font-mono text-slate-500 truncate">
                        {tx.orderId} · {tx.customerMobile}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatInr(tx.amountInr)}
                      </p>
                      <p
                        className={`text-xs font-medium capitalize inline-flex items-center gap-1 ${
                          tx.status === 'success'
                            ? 'text-emerald-700'
                            : tx.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {tx.status === 'success' && <CheckCircle2 className="w-3 h-3" />}
                        {tx.status === 'pending' && <Clock className="w-3 h-3" />}
                        {tx.status === 'failed' && <XCircle className="w-3 h-3" />}
                        <span>{tx.status}</span>
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSelectedTx(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tx-detail-title"
            className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="tx-detail-title" className="text-lg font-bold text-slate-900">
                  Transaction Details
                </h2>
                <p className="text-xs font-mono text-blue-700 mt-0.5">{selectedTx.orderId}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close transaction details"
                className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Amount</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatInr(selectedTx.amountInr)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Gateway Charge</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  {formatInr(selectedTx.chargeInr)}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Customer Mobile</span>
                <span className="font-mono text-slate-800">{selectedTx.customerMobile}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Remark</span>
                <span className="text-slate-800 text-right">{selectedTx.remark}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">UTR Reference</span>
                <span className="font-mono text-slate-800">{selectedTx.utr ?? 'Pending'}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Date</span>
                <span className="text-slate-800 tabular-nums">
                  {new Date(selectedTx.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {selectedTx.status === 'pending' && (
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateStatus(selectedTx, 'success');
                    setSelectedTx(null);
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  Confirm Payment
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateStatus(selectedTx, 'failed');
                    setSelectedTx(null);
                  }}
                  className="flex-1 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
                >
                  Mark Failed
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
