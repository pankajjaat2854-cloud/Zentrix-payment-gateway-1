import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Link2,
  Settings2,
  XCircle,
} from 'lucide-react';
import type {
  FamAppPublicConfig,
  MerchantProfile,
  NavSection,
  TransactionRecord,
} from '../types/gateway';
import {
  buildDailyVolumeSeries,
  computeDashboardMetrics,
  formatInr,
  getPlanById,
} from '../utils/gatewayLogic';

interface DashboardViewProps {
  profile: MerchantProfile;
  transactions: TransactionRecord[];
  famAppConfig: FamAppPublicConfig;
  onNavigate: (section: NavSection) => void;
  onOpenFamAppPopup: () => void;
}

export function DashboardView({
  profile,
  transactions,
  famAppConfig,
  onNavigate,
  onOpenFamAppPopup,
}: DashboardViewProps) {
  const [chartTab, setChartTab] = useState<'daily' | 'breakdown'>('daily');
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);

  const metrics = useMemo(() => computeDashboardMetrics(transactions), [transactions]);
  const dailySeries = useMemo(() => buildDailyVolumeSeries(transactions, 7), [transactions]);
  const currentPlan = getPlanById(profile.planId);

  const maxDayTotal = useMemo(
    () => Math.max(...dailySeries.map((d) => d.totalAmount), 100),
    [dailySeries],
  );

  const activeDay =
    dailySeries.find((d) => d.dateKey === hoveredDayKey) ??
    dailySeries[dailySeries.length - 1];

  const totalShareBase = Math.max(metrics.totalAmountInr, 1);
  const successSharePct = Math.round((metrics.successAmountInr / totalShareBase) * 100);
  const pendingSharePct = Math.round((metrics.pendingAmountInr / totalShareBase) * 100);
  const failedSharePct = Math.max(0, 100 - successSharePct - pendingSharePct);

  return (
    <div className="space-y-6">
      {/* Hero Summary Card */}
      <section className="rounded-3xl zpg-blue-gradient text-white p-6 sm:p-8 shadow-lg shadow-blue-900/15">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-blue-100">
              <span>{profile.fullName}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {currentPlan.name} Plan ({currentPlan.gatewayChargeLabel} fee)
              </span>
            </div>
            <p className="text-sm font-medium text-blue-100/90">Settled UPI Volume</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
              {formatInr(metrics.successAmountInr)}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/85 tabular-nums">
              {metrics.successRatePct}% settlement rate across {metrics.totalCount} total transactions
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('paylink-create')}
              className="col-span-2 sm:col-span-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Link2 className="w-4 h-4" />
              <span>Create PayLink</span>
            </button>
            <button
              type="button"
              onClick={onOpenFamAppPopup}
              className="min-h-[44px] px-3 sm:px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap truncate"
            >
              <Settings2 className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {famAppConfig.configured ? `FamApp: ${famAppConfig.upiId}` : 'FamApp Connect'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('api-wallet')}
              className="min-h-[44px] px-3 sm:px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>API Keys</span>
            </button>
          </div>
        </div>
      </section>

      {/* Success / Pending / Failed Counts */}
      <section aria-label="Transaction status counts" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Success</span>
            </div>
            <p
              data-testid="count-success"
              className="mt-2 text-3xl font-bold text-slate-900 tabular-nums"
            >
              {metrics.successCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatInr(metrics.successAmountInr)} collected
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {metrics.totalCount > 0
              ? `${Math.round((metrics.successCount / metrics.totalCount) * 100)}%`
              : '0%'}
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-amber-700">
              <Clock className="w-4 h-4 shrink-0" />
              <span>Pending</span>
            </div>
            <p
              data-testid="count-pending"
              className="mt-2 text-3xl font-bold text-slate-900 tabular-nums"
            >
              {metrics.pendingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatInr(metrics.pendingAmountInr)} awaiting UPI
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {metrics.totalCount > 0
              ? `${Math.round((metrics.pendingCount / metrics.totalCount) * 100)}%`
              : '0%'}
          </span>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-rose-700">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>Failed</span>
            </div>
            <p
              data-testid="count-failed"
              className="mt-2 text-3xl font-bold text-slate-900 tabular-nums"
            >
              {metrics.failedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {formatInr(metrics.failedAmountInr)} expired / declined
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {metrics.totalCount > 0
              ? `${Math.round((metrics.failedCount / metrics.totalCount) * 100)}%`
              : '0%'}
          </span>
        </div>
      </section>

      {/* Main Content Split: Amount Breakdown Chart + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Amount Breakdown Chart */}
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                Amount Breakdown
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Total processed: {formatInr(metrics.totalAmountInr)} · Gateway fees:{' '}
                {formatInr(metrics.totalChargesInr)}
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 self-start">
              <button
                type="button"
                onClick={() => setChartTab('daily')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  chartTab === 'daily'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                7-Day Volume
              </button>
              <button
                type="button"
                onClick={() => setChartTab('breakdown')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  chartTab === 'breakdown'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Status Split
              </button>
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No transactions found</p>
              <p className="text-xs text-slate-500">
                Create a PayLink to start tracking daily UPI volume and status breakdown.
              </p>
            </div>
          ) : chartTab === 'daily' ? (
            <div className="pt-5 space-y-4">
              {/* Interactive Day Readout */}
              {activeDay && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2.5">
                  <span className="font-semibold text-slate-800">{activeDay.label}</span>
                  <div className="flex flex-wrap items-center gap-4 tabular-nums">
                    <span className="text-emerald-700">
                      Success: {formatInr(activeDay.successAmount)}
                    </span>
                    <span className="text-amber-700">
                      Pending: {formatInr(activeDay.pendingAmount)}
                    </span>
                    <span className="text-rose-700">
                      Failed: {formatInr(activeDay.failedAmount)}
                    </span>
                  </div>
                </div>
              )}

              {/* Stacked Vertical Bar Chart */}
              <div
                className="h-52 flex items-end justify-between gap-2 sm:gap-3 pt-4 pb-1"
                role="img"
                aria-label="7-day UPI transaction amount breakdown chart"
              >
                {dailySeries.map((bucket) => {
                  const successH = Math.round((bucket.successAmount / maxDayTotal) * 148);
                  const pendingH = Math.round((bucket.pendingAmount / maxDayTotal) * 148);
                  const failedH = Math.round((bucket.failedAmount / maxDayTotal) * 148);
                  const isSelected = activeDay?.dateKey === bucket.dateKey;

                  return (
                    <button
                      key={bucket.dateKey}
                      type="button"
                      onMouseEnter={() => setHoveredDayKey(bucket.dateKey)}
                      onFocus={() => setHoveredDayKey(bucket.dateKey)}
                      onClick={() => setHoveredDayKey(bucket.dateKey)}
                      className={`flex-1 flex flex-col items-center gap-2 group focus:outline-none`}
                    >
                      <div
                        className={`w-full max-w-[40px] h-[156px] rounded-xl flex flex-col justify-end overflow-hidden p-1 transition-colors ${
                          isSelected ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-slate-50'
                        }`}
                      >
                        {bucket.totalAmount === 0 ? (
                          <div className="w-full h-1.5 rounded-full bg-slate-200" />
                        ) : (
                          <div className="w-full flex flex-col gap-0.5">
                            {failedH > 0 && (
                              <div
                                style={{ height: `${Math.max(failedH, 4)}px` }}
                                className="w-full rounded-sm bg-rose-500"
                              />
                            )}
                            {pendingH > 0 && (
                              <div
                                style={{ height: `${Math.max(pendingH, 4)}px` }}
                                className="w-full rounded-sm bg-amber-400"
                              />
                            )}
                            {successH > 0 && (
                              <div
                                style={{ height: `${Math.max(successH, 6)}px` }}
                                className="w-full rounded-md bg-blue-600 group-hover:bg-blue-700 transition-colors"
                              />
                            )}
                          </div>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          isSelected ? 'text-blue-700 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {bucket.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
                  <span>Success Amount</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
                  <span>Pending Amount</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  <span>Failed Amount</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="pt-5 space-y-5">
              {/* Proportional Stacked Progress Bar */}
              <div>
                <div className="h-4 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {successSharePct > 0 && (
                    <div
                      style={{ width: `${successSharePct}%` }}
                      className="bg-blue-600 h-full"
                    />
                  )}
                  {pendingSharePct > 0 && (
                    <div
                      style={{ width: `${pendingSharePct}%` }}
                      className="bg-amber-400 h-full"
                    />
                  )}
                  {failedSharePct > 0 && (
                    <div
                      style={{ width: `${failedSharePct}%` }}
                      className="bg-rose-500 h-full"
                    />
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Success Volume</p>
                    <p className="text-xs text-slate-500">
                      {metrics.successCount} settled UPI payments
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatInr(metrics.successAmountInr)}
                    </p>
                    <p className="text-xs text-blue-700">{successSharePct}% of volume</p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Pending Volume</p>
                    <p className="text-xs text-slate-500">
                      {metrics.pendingCount} open PayLinks awaiting payment
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatInr(metrics.pendingAmountInr)}
                    </p>
                    <p className="text-xs text-amber-700">{pendingSharePct}% of volume</p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Failed Volume</p>
                    <p className="text-xs text-slate-500">
                      {metrics.failedCount} expired or canceled intents
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-sm font-semibold text-slate-900">
                      {formatInr(metrics.failedAmountInr)}
                    </p>
                    <p className="text-xs text-rose-700">{failedSharePct}% of volume</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-slate-900">
                Recent Activity
              </h2>
              <p className="text-xs text-slate-500">Latest UPI orders and PayLinks</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No transactions found</p>
              <button
                type="button"
                onClick={() => onNavigate('paylink-create')}
                className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium"
              >
                Create First PayLink
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {transactions.slice(0, 5).map((tx) => (
                <li
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {tx.remark}
                    </p>
                    <p className="text-xs text-slate-500 font-mono truncate">
                      {tx.orderId} · {tx.customerMobile}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                      {formatInr(tx.amountInr)}
                    </p>
                    <p
                      className={`text-xs font-medium inline-flex items-center gap-1 ${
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
                      <span className="capitalize">{tx.status}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
