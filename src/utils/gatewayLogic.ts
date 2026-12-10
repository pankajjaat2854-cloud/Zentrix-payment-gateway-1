import type {
  MerchantCategory,
  PlanId,
  SubscriptionPlan,
  TransactionRecord,
} from '../types/gateway';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    priceInr: 0,
    appsLabel: '1',
    txLimitLabel: '100',
    gatewayChargeLabel: '2%',
    chargeRate: 0.02,
    audience: 'For testing UPI checkouts and small prototypes',
  },
  {
    id: 'starter',
    name: 'Starter',
    priceInr: 29,
    appsLabel: '3',
    txLimitLabel: '1,000',
    gatewayChargeLabel: '1%',
    chargeRate: 0.01,
    audience: 'For early apps, indie websites, and Telegram bots',
  },
  {
    id: 'plus',
    name: 'Plus',
    priceInr: 49,
    appsLabel: '5',
    txLimitLabel: '5,000',
    gatewayChargeLabel: '0.5%',
    chargeRate: 0.005,
    audience: 'For growing merchants with steady daily payments',
  },
  {
    id: 'pro',
    name: 'Pro',
    priceInr: 100,
    appsLabel: '10',
    txLimitLabel: '25,000',
    gatewayChargeLabel: '0.25%',
    chargeRate: 0.0025,
    audience: 'For high-throughput platforms and multi-bot setups',
  },
  {
    id: 'unlimited',
    name: 'Unlimited',
    priceInr: 149,
    appsLabel: 'Unlimited',
    txLimitLabel: 'Unlimited',
    gatewayChargeLabel: 'No charge',
    chargeRate: 0,
    audience: 'Zero gateway fees with unrestricted project scale',
  },
];

export function getPlanById(planId: PlanId): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === planId) ?? SUBSCRIPTION_PLANS[0];
}

export function calculateGatewayCharge(amountInr: number, planId: PlanId): number {
  if (!Number.isFinite(amountInr) || amountInr <= 0) return 0;
  const plan = getPlanById(planId);
  return Math.round(amountInr * plan.chargeRate * 100) / 100;
}

export interface DashboardMetrics {
  successCount: number;
  pendingCount: number;
  failedCount: number;
  totalCount: number;
  successAmountInr: number;
  pendingAmountInr: number;
  failedAmountInr: number;
  totalAmountInr: number;
  totalChargesInr: number;
  successRatePct: number;
}

export function computeDashboardMetrics(transactions: TransactionRecord[]): DashboardMetrics {
  let successCount = 0;
  let pendingCount = 0;
  let failedCount = 0;
  let successAmountInr = 0;
  let pendingAmountInr = 0;
  let failedAmountInr = 0;
  let totalChargesInr = 0;

  for (const tx of transactions) {
    if (tx.status === 'success') {
      successCount += 1;
      successAmountInr += tx.amountInr;
      totalChargesInr += tx.chargeInr;
    } else if (tx.status === 'pending') {
      pendingCount += 1;
      pendingAmountInr += tx.amountInr;
    } else if (tx.status === 'failed') {
      failedCount += 1;
      failedAmountInr += tx.amountInr;
    }
  }

  const totalCount = successCount + pendingCount + failedCount;
  const totalAmountInr =
    Math.round((successAmountInr + pendingAmountInr + failedAmountInr) * 100) / 100;
  const successRatePct =
    totalCount > 0 ? Math.round((successCount / totalCount) * 1000) / 10 : 0;

  return {
    successCount,
    pendingCount,
    failedCount,
    totalCount,
    successAmountInr: Math.round(successAmountInr * 100) / 100,
    pendingAmountInr: Math.round(pendingAmountInr * 100) / 100,
    failedAmountInr: Math.round(failedAmountInr * 100) / 100,
    totalAmountInr,
    totalChargesInr: Math.round(totalChargesInr * 100) / 100,
    successRatePct,
  };
}

export interface VolumeBucket {
  dateKey: string;
  label: string;
  successAmount: number;
  pendingAmount: number;
  failedAmount: number;
  totalAmount: number;
}

export function buildDailyVolumeSeries(
  transactions: TransactionRecord[],
  days = 7,
  referenceDate = new Date(),
): VolumeBucket[] {
  const buckets: VolumeBucket[] = [];
  const bucketMap = new Map<string, VolumeBucket>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(referenceDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const bucket: VolumeBucket = {
      dateKey,
      label,
      successAmount: 0,
      pendingAmount: 0,
      failedAmount: 0,
      totalAmount: 0,
    };
    buckets.push(bucket);
    bucketMap.set(dateKey, bucket);
  }

  for (const tx of transactions) {
    const key = tx.createdAt.slice(0, 10);
    const target = bucketMap.get(key);
    if (!target) continue;
    if (tx.status === 'success') target.successAmount += tx.amountInr;
    else if (tx.status === 'pending') target.pendingAmount += tx.amountInr;
    else if (tx.status === 'failed') target.failedAmount += tx.amountInr;
    target.totalAmount += tx.amountInr;
  }

  return buckets;
}

export function formatInr(amount: number): string {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidUpiId(upiId: string): boolean {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId.trim());
}

export function isValidIndianMobile(mobile: string): boolean {
  const digits = mobile.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits);
}

export function validateSignUpPage1(input: {
  gmail: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (!isValidEmail(input.gmail)) {
    return 'Enter a valid Gmail address.';
  }
  if (input.password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  if (input.password !== input.confirmPassword) {
    return 'Passwords do not match.';
  }
  return null;
}

export function validateSignUpPage2(input: {
  fullName: string;
  category: MerchantCategory;
}): string | null {
  if (input.fullName.trim().length < 2) {
    return 'Enter your full name (at least 2 characters).';
  }
  if (!['App', 'Website', 'Telegram Bot'].includes(input.category)) {
    return 'Select a valid category.';
  }
  return null;
}

export function validatePayLinkInput(input: {
  orderId: string;
  amount: string;
  customerMobile: string;
  remark: string;
}): string | null {
  if (input.orderId.trim().length < 3) {
    return 'Order ID must be at least 3 characters.';
  }
  const numAmount = Number(input.amount);
  if (!Number.isFinite(numAmount) || numAmount < 1 || numAmount > 1000000) {
    return 'Amount must be between ₹1 and ₹10,00,000.';
  }
  if (!isValidIndianMobile(input.customerMobile)) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  if (input.remark.trim().length < 2) {
    return 'Enter a short payment remark.';
  }
  return null;
}

export function advanceSecretTapState(
  prevCount: number,
  lastTapMs: number,
  nowMs: number,
  target = 7,
  windowMs = 3500,
): { count: number; triggered: boolean; lastTapMs: number } {
  const withinWindow = lastTapMs > 0 && nowMs - lastTapMs <= windowMs;
  const nextCount = withinWindow ? prevCount + 1 : 1;
  if (nextCount >= target) {
    return { count: 0, triggered: true, lastTapMs: 0 };
  }
  return { count: nextCount, triggered: false, lastTapMs: nowMs };
}

export function generateApiKey(env: 'live' | 'test'): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let token = '';
  for (let i = 0; i < 28; i += 1) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return `zpg_${env}_${token}`;
}

export function generateWebhookSecret(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 24; i += 1) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return `whsec_zpg_${token}`;
}

export function generateOrderId(): string {
  const suffix = Math.floor(100000 + Math.random() * 900000);
  return `ZPG-${suffix}`;
}
