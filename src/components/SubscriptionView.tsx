import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import type { PlanId } from '../types/gateway';
import { SUBSCRIPTION_PLANS, formatInr } from '../utils/gatewayLogic';

interface SubscriptionViewProps {
  currentPlanId: PlanId;
  onUpgradePlan: (planId: PlanId) => Promise<void>;
}

export function SubscriptionView({
  currentPlanId,
  onUpgradePlan,
}: SubscriptionViewProps) {
  const [recentNotice, setRecentNotice] = useState<string | null>(null);
  const [upgradingPlanId, setUpgradingPlanId] = useState<PlanId | null>(null);

  const handleSelectPlan = async (planId: PlanId, planName: string) => {
    setUpgradingPlanId(planId);
    try {
      await onUpgradePlan(planId);
      setRecentNotice(`Active plan switched to ${planName}.`);
      window.setTimeout(() => setRecentNotice(null), 2600);
    } finally {
      setUpgradingPlanId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Subscription Plans
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monthly UPI gateway plans in ₹ with transparent per-transaction fee tiers.
          </p>
        </div>

        {recentNotice && (
          <div
            role="status"
            className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{recentNotice}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const isUnlimited = plan.id === 'unlimited';
          const isUpgrading = upgradingPlanId === plan.id;

          return (
            <article
              key={plan.id}
              data-testid={`plan-card-${plan.id}`}
              className={`rounded-3xl p-6 flex flex-col justify-between transition-shadow ${
                isCurrent
                  ? 'zpg-blue-gradient text-white shadow-lg shadow-blue-900/20'
                  : 'bg-white border border-slate-200/80 text-slate-900 hover:shadow-md'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      className={`text-lg font-bold ${
                        isCurrent ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {plan.name}
                    </h2>
                    <p
                      className={`text-xs mt-1 ${
                        isCurrent ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {plan.audience}
                    </p>
                  </div>

                  {isCurrent && (
                    <span className="px-2.5 py-1 rounded-lg bg-white text-blue-900 text-[11px] font-bold whitespace-nowrap shrink-0">
                      Current plan
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="text-3xl font-bold tabular-nums">
                    {formatInr(plan.priceInr)}
                  </span>
                  <span
                    className={`text-xs ${
                      isCurrent ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    / month
                  </span>
                </div>

                <dl
                  className={`divide-y text-sm pt-2 ${
                    isCurrent ? 'divide-white/15' : 'divide-slate-100'
                  }`}
                >
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className={isCurrent ? 'text-blue-100' : 'text-slate-500'}>
                      Apps / Projects
                    </dt>
                    <dd className="font-semibold tabular-nums">{plan.appsLabel}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className={isCurrent ? 'text-blue-100' : 'text-slate-500'}>
                      Transactions / month
                    </dt>
                    <dd className="font-semibold tabular-nums">{plan.txLimitLabel}</dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <dt className={isCurrent ? 'text-blue-100' : 'text-slate-500'}>
                      Gateway charge
                    </dt>
                    <dd
                      className={`font-bold tabular-nums ${
                        isUnlimited && !isCurrent ? 'text-blue-700' : ''
                      }`}
                    >
                      {plan.gatewayChargeLabel}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="pt-5">
                {isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full min-h-[44px] rounded-xl bg-white/20 text-white text-sm font-semibold cursor-default"
                  >
                    Active Plan
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={upgradingPlanId !== null}
                    onClick={() => handleSelectPlan(plan.id, plan.name)}
                    className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                  >
                    <span>{isUpgrading ? 'Updating...' : 'Upgrade'}</span>
                    {!isUpgrading && <ArrowUpRight className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
