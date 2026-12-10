import React from 'react';
import { ArrowLeft, BarChart3, Send, Wallet } from 'lucide-react';
import type { ApiKeys, NavSection, TransactionRecord } from '../types/gateway';
import { computeDashboardMetrics, formatInr } from '../utils/gatewayLogic';

interface ExtraDashboardsViewProps {
  section: 'extra-analytics' | 'extra-bot-webhooks' | 'extra-settlements';
  transactions: TransactionRecord[];
  apiKeys: ApiKeys;
  onNavigate: (section: NavSection) => void;
}

export function ExtraDashboardsView({
  section,
  transactions,
  apiKeys,
  onNavigate,
}: ExtraDashboardsViewProps) {
  const metrics = computeDashboardMetrics(transactions);
  const netSettled = Math.max(0, metrics.successAmountInr - metrics.totalChargesInr);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Main Dashboard</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {section === 'extra-analytics'
              ? 'Merchant Analytics Dashboard'
              : section === 'extra-bot-webhooks'
                ? 'Telegram Bot & Webhook Console'
                : 'Settlements & Payouts'}
          </h1>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => onNavigate('extra-analytics')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              section === 'extra-analytics'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analytics
          </button>
          <button
            type="button"
            onClick={() => onNavigate('extra-bot-webhooks')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              section === 'extra-bot-webhooks'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bot Console
          </button>
          <button
            type="button"
            onClick={() => onNavigate('extra-settlements')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              section === 'extra-settlements'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Settlements
          </button>
        </div>
      </div>

      {section === 'extra-analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <BarChart3 className="w-4 h-4" />
              <span>Conversion Rate</span>
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {metrics.successRatePct}%
            </p>
            <p className="text-xs text-slate-500">
              {metrics.successCount} paid out of {metrics.totalCount} intents
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-1">
            <p className="text-xs font-semibold text-slate-500">Average Ticket Size</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {metrics.successCount > 0
                ? formatInr(metrics.successAmountInr / metrics.successCount)
                : '₹0'}
            </p>
            <p className="text-xs text-slate-500">Across settled UPI payments</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-1">
            <p className="text-xs font-semibold text-slate-500">Gateway Charges</p>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatInr(metrics.totalChargesInr)}
            </p>
            <p className="text-xs text-slate-500">Calculated by your active plan</p>
          </div>
        </div>
      )}

      {section === 'extra-bot-webhooks' && (
        <section className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Send className="w-4 h-4 text-blue-600" />
            <span>24/7 Python Telegram Bot Integration (bot-hosting.net)</span>
          </div>
          <p className="text-sm text-slate-600">
            Your bot posts PayLink requests with your API key and receives real-time signed callbacks at your configured webhook URL.
          </p>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <span className="text-slate-500">Webhook Target</span>
              <span className="font-mono text-slate-900 truncate">{apiKeys.webhookUrl}</span>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <span className="text-slate-500">Signing Secret</span>
              <span className="font-mono text-slate-900">{apiKeys.webhookSecret}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('api-wallet')}
            className="min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            Manage Keys in API Wallet
          </button>
        </section>
      )}

      {section === 'extra-settlements' && (
        <section className="rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Wallet className="w-4 h-4 text-blue-600" />
            <span>Direct UPI Settlement Summary</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Gross Settled</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatInr(metrics.successAmountInr)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Plan Gateway Fees</p>
              <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatInr(metrics.totalChargesInr)}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs text-blue-700 font-medium">Net Payout</p>
              <p className="text-xl font-bold text-blue-900 tabular-nums mt-1">
                {formatInr(netSettled)}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
