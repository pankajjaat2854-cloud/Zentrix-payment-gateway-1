import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBSCRIPTION_PLANS,
  advanceSecretTapState,
  buildDailyVolumeSeries,
  calculateGatewayCharge,
  computeDashboardMetrics,
  getPlanById,
  validatePayLinkInput,
  validateSignUpPage1,
  validateSignUpPage2,
} from './gatewayLogic';
import type { TransactionRecord } from '../types/gateway';

test('subscription plans match requested pricing and charge rates', () => {
  assert.equal(SUBSCRIPTION_PLANS.length, 5);
  assert.equal(getPlanById('free').priceInr, 0);
  assert.equal(getPlanById('starter').priceInr, 29);
  assert.equal(getPlanById('plus').priceInr, 49);
  assert.equal(getPlanById('pro').priceInr, 100);
  assert.equal(getPlanById('unlimited').priceInr, 149);

  assert.equal(calculateGatewayCharge(1000, 'free'), 20);
  assert.equal(calculateGatewayCharge(1000, 'starter'), 10);
  assert.equal(calculateGatewayCharge(1000, 'plus'), 5);
  assert.equal(calculateGatewayCharge(1000, 'pro'), 2.5);
  assert.equal(calculateGatewayCharge(1000, 'unlimited'), 0);
});

test('dashboard metrics accurately tally counts and amounts', () => {
  const sample: TransactionRecord[] = [
    {
      id: 'tx1',
      orderId: 'ZPG-101',
      amountInr: 500,
      chargeInr: 10,
      customerMobile: '9876543210',
      remark: 'Bot sub',
      status: 'success',
      createdAt: '2026-12-10T05:00:00.000Z',
    },
    {
      id: 'tx2',
      orderId: 'ZPG-102',
      amountInr: 300,
      chargeInr: 0,
      customerMobile: '9876543211',
      remark: 'Checkout',
      status: 'pending',
      createdAt: '2026-12-10T05:10:00.000Z',
    },
    {
      id: 'tx3',
      orderId: 'ZPG-103',
      amountInr: 200,
      chargeInr: 0,
      customerMobile: '9876543212',
      remark: 'Retry',
      status: 'failed',
      createdAt: '2026-12-10T05:20:00.000Z',
    },
  ];

  const metrics = computeDashboardMetrics(sample);
  assert.equal(metrics.successCount, 1);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.failedCount, 1);
  assert.equal(metrics.totalCount, 3);
  assert.equal(metrics.successAmountInr, 500);
  assert.equal(metrics.pendingAmountInr, 300);
  assert.equal(metrics.failedAmountInr, 200);
  assert.equal(metrics.totalAmountInr, 1000);
  assert.equal(metrics.totalChargesInr, 10);
});

test('daily volume series groups amounts across 7-day window', () => {
  const ref = new Date('2026-12-10T12:00:00.000Z');
  const sample: TransactionRecord[] = [
    {
      id: 'tx1',
      orderId: 'ZPG-201',
      amountInr: 1200,
      chargeInr: 24,
      customerMobile: '9876543210',
      remark: 'Order',
      status: 'success',
      createdAt: '2026-12-10T06:00:00.000Z',
    },
    {
      id: 'tx2',
      orderId: 'ZPG-202',
      amountInr: 450,
      chargeInr: 0,
      customerMobile: '9876543210',
      remark: 'Order',
      status: 'pending',
      createdAt: '2026-12-09T06:00:00.000Z',
    },
  ];

  const series = buildDailyVolumeSeries(sample, 7, ref);
  assert.equal(series.length, 7);
  assert.equal(series[6].dateKey, '2026-12-10');
  assert.equal(series[6].successAmount, 1200);
  assert.equal(series[5].dateKey, '2026-12-09');
  assert.equal(series[5].pendingAmount, 450);
});

test('sign up and paylink validators enforce field constraints', () => {
  assert.ok(validateSignUpPage1({ gmail: 'bad', password: 'secret', confirmPassword: 'secret' }));
  assert.ok(
    validateSignUpPage1({
      gmail: 'user@gmail.com',
      password: 'secret1',
      confirmPassword: 'secret2',
    }),
  );
  assert.equal(
    validateSignUpPage1({
      gmail: 'user@gmail.com',
      password: 'secret1',
      confirmPassword: 'secret1',
    }),
    null,
  );

  assert.equal(validateSignUpPage2({ fullName: 'Aarav', category: 'Telegram Bot' }), null);
  assert.ok(validatePayLinkInput({ orderId: 'Z1', amount: '500', customerMobile: '9876543210', remark: 'Fee' }));
  assert.ok(validatePayLinkInput({ orderId: 'ZPG-100', amount: '0', customerMobile: '9876543210', remark: 'Fee' }));
  assert.ok(validatePayLinkInput({ orderId: 'ZPG-100', amount: '500', customerMobile: '12345', remark: 'Fee' }));
  assert.equal(
    validatePayLinkInput({
      orderId: 'ZPG-100',
      amount: '500',
      customerMobile: '9876543210',
      remark: 'Bot subscription',
    }),
    null,
  );
});

test('secret 7-tap state triggers on 7th tap within time window and resets on timeout', () => {
  let state = { count: 0, triggered: false, lastTapMs: 0 };
  for (let i = 1; i <= 6; i += 1) {
    state = advanceSecretTapState(state.count, state.lastTapMs, 1000 + i * 200);
    assert.equal(state.triggered, false);
    assert.equal(state.count, i);
  }
  state = advanceSecretTapState(state.count, state.lastTapMs, 2400);
  assert.equal(state.triggered, true);
  assert.equal(state.count, 0);

  // Timeout resets back to 1
  const reset = advanceSecretTapState(4, 1000, 10000);
  assert.equal(reset.count, 1);
  assert.equal(reset.triggered, false);
});
