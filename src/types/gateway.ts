export type MerchantCategory = 'App' | 'Website' | 'Telegram Bot';

export type PlanId = 'free' | 'starter' | 'plus' | 'pro' | 'unlimited';

export type TransactionStatus = 'success' | 'pending' | 'failed';

export type NavSection =
  | 'dashboard'
  | 'api-wallet'
  | 'paylink-create'
  | 'paylink-logs'
  | 'cashier-settings'
  | 'transactions'
  | 'subscription'
  | 'profile'
  | 'extra-analytics'
  | 'extra-bot-webhooks'
  | 'extra-settlements'
  | 'admin';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  priceInr: number;
  appsLabel: string;
  txLimitLabel: string;
  gatewayChargeLabel: string;
  chargeRate: number;
  audience: string;
}

export interface TransactionRecord {
  id: string;
  orderId: string;
  amountInr: number;
  chargeInr: number;
  customerMobile: string;
  remark: string;
  status: TransactionStatus;
  createdAt: string;
  utr?: string;
  payLinkId?: string;
}

export interface PayLinkRecord {
  id: string;
  orderId: string;
  amountInr: number;
  customerMobile: string;
  remark: string;
  url: string;
  status: TransactionStatus;
  createdAt: string;
}

export type LiveLogEvent =
  | 'CREATED'
  | 'UPI_INTENT_OPENED'
  | 'SUCCESS'
  | 'PENDING'
  | 'FAILED';

export interface LiveLogEntry {
  id: string;
  timestamp: string;
  orderId: string;
  event: LiveLogEvent;
  amountInr: number;
  message: string;
}

export interface ApiKeys {
  liveKey: string;
  testKey: string;
  webhookSecret: string;
  webhookUrl: string;
}

export interface MerchantProfile {
  id: string;
  fullName: string;
  gmail: string;
  category: MerchantCategory;
  avatarDataUrl: string | null;
  planId: PlanId;
  createdAt: string;
}

export interface FamAppPublicConfig {
  configured: boolean;
  upiId: string;
  famAppGmail: string;
  maskedPassword: string;
  updatedAt: string | null;
}

export interface AdminStatusResponse {
  adminUidConfigured: boolean;
  envConfigured: boolean;
  claimed: boolean;
}

export interface AdminOverview {
  adminEmail: string;
  adminUid: string | null;
  famAppConfiguredMerchants: number;
  configuredCredentials: Array<{
    uid: string;
    upiId: string;
    famAppGmail: string;
    updatedAt: string;
  }>;
}
