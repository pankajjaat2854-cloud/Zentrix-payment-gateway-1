import React, { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, RefreshCw, Webhook } from 'lucide-react';
import type { ApiKeys } from '../types/gateway';

interface ApiWalletViewProps {
  apiKeys: ApiKeys;
  onRotateKey: (env: 'live' | 'test') => Promise<void>;
  onUpdateWebhookUrl: (url: string) => Promise<void>;
}

function maskKey(key: string): string {
  if (key.length <= 14) return '••••••••••••';
  return `${key.slice(0, 11)}••••••••••••${key.slice(-4)}`;
}

export function ApiWalletView({
  apiKeys,
  onRotateKey,
  onUpdateWebhookUrl,
}: ApiWalletViewProps) {
  const [showLive, setShowLive] = useState(false);
  const [showTest, setShowTest] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [webhookInput, setWebhookInput] = useState(apiKeys.webhookUrl);
  const [webhookSaved, setWebhookSaved] = useState(false);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [rotatingEnv, setRotatingEnv] = useState<'live' | 'test' | null>(null);

  useEffect(() => {
    setWebhookInput(apiKeys.webhookUrl);
  }, [apiKeys.webhookUrl]);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard fallback ignored cleanly in restricted environments
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWebhook(true);
    try {
      await onUpdateWebhookUrl(webhookInput);
      setWebhookSaved(true);
      window.setTimeout(() => setWebhookSaved(false), 2000);
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleRotate = async (env: 'live' | 'test') => {
    setRotatingEnv(env);
    try {
      await onRotateKey(env);
    } finally {
      setRotatingEnv(null);
    }
  };

  const pythonSnippet = `import requests

res = requests.post(
    "https://api.zentrixpay.in/v1/paylinks",
    headers={"Authorization": "Bearer ${apiKeys.liveKey}"},
    json={
        "order_id": "ZPG-100291",
        "amount": 499,
        "customer_mobile": "9876543210",
        "remark": "Telegram Bot VIP"
    }
)`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">API Wallet</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your Live and Test API credentials for web apps, mobile checkouts, and 24/7 Python Telegram bots.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Live API Key */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-blue-600" />
                <span>Live API Key</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Production UPI settlements and real FamApp IMAP matching.
              </p>
            </div>
            <span className="text-xs font-medium text-emerald-700">Active</span>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-2">
            <code
              data-testid="live-api-key"
              className="text-xs sm:text-sm font-mono text-slate-800 truncate"
            >
              {showLive ? apiKeys.liveKey : maskKey(apiKeys.liveKey)}
            </code>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowLive((prev) => !prev)}
                aria-label={showLive ? 'Hide live API key' : 'Reveal live API key'}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-200/70 text-slate-600 flex items-center justify-center transition-colors"
              >
                {showLive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => handleCopy('live', apiKeys.liveKey)}
                aria-label="Copy Live API Key"
                className="min-h-[36px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copiedId === 'live' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-500">Keep secret on your backend or bot host.</span>
            <button
              type="button"
              disabled={rotatingEnv === 'live'}
              onClick={() => handleRotate('live')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{rotatingEnv === 'live' ? 'Rotating...' : 'Rotate key'}</span>
            </button>
          </div>
        </section>

        {/* Test API Key */}
        <section className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <KeyRound className="w-4 h-4 text-slate-600" />
                <span>Test API Key</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Sandbox key for testing PayLink creation and webhook payloads safely.
              </p>
            </div>
            <span className="text-xs font-medium text-amber-700">Sandbox</span>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-2">
            <code
              data-testid="test-api-key"
              className="text-xs sm:text-sm font-mono text-slate-800 truncate"
            >
              {showTest ? apiKeys.testKey : maskKey(apiKeys.testKey)}
            </code>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowTest((prev) => !prev)}
                aria-label={showTest ? 'Hide test API key' : 'Reveal test API key'}
                className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-slate-200/70 text-slate-600 flex items-center justify-center transition-colors"
              >
                {showTest ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => handleCopy('test', apiKeys.testKey)}
                aria-label="Copy Test API Key"
                className="min-h-[36px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {copiedId === 'test' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-500">Zero settlement impact in test mode.</span>
            <button
              type="button"
              disabled={rotatingEnv === 'test'}
              onClick={() => handleRotate('test')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{rotatingEnv === 'test' ? 'Rotating...' : 'Rotate key'}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Webhook & Telegram Bot Integration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Webhook className="w-4 h-4 text-blue-600" />
            <span>Webhook Endpoint</span>
          </div>
          <p className="text-xs text-slate-500">
            Receive instant payment confirmation callbacks on your Python Telegram bot (e.g. bot-hosting.net) or backend server.
          </p>

          <form onSubmit={handleSaveWebhook} className="space-y-3">
            <div>
              <label htmlFor="webhook-url" className="block text-xs font-medium text-slate-700 mb-1.5">
                Callback URL
              </label>
              <input
                id="webhook-url"
                type="url"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                placeholder="https://bot-hosting.net/webhook/zpg"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs font-mono text-slate-500 truncate">
                Secret: {apiKeys.webhookSecret}
              </span>
              <button
                type="submit"
                disabled={savingWebhook}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {savingWebhook ? 'Saving...' : webhookSaved ? 'Saved' : 'Save URL'}
              </button>
            </div>
          </form>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-slate-900 text-slate-100 p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Python Bot Quickstart (bot-hosting.net)
              </h2>
              <p className="text-xs text-slate-400">
                Create a PayLink directly from your 24/7 Telegram bot
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('snippet', pythonSnippet)}
              className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {copiedId === 'snippet' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
          <pre className="text-xs font-mono text-blue-100 overflow-x-auto leading-relaxed bg-slate-950/60 rounded-xl p-4">
            <code>{pythonSnippet}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
