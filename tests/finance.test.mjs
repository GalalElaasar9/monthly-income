import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWalletBalance,
  computeAllWalletsTotal,
  computeBudgetMetrics,
  computeFinancialHealthScore,
  computeZakat,
  computeInstallmentPlan,
  buildWhatsAppPaymentUrl
} from '../src/utils/finance.js';
import {
  parseNumberInput,
  normalizeDateString,
  getProfileConfig,
  USER_PROFILES,
  DEFAULT_WALLETS,
  CURRENCIES
} from '../src/constants.js';
import { DS } from '../src/designSystem.js';

test('computeWalletBalance calculates initial + received incomes - withdrawals + transfers', () => {
  const wallet = { id: 'w-cash', initialBalance: 1000 };
  const incomes = [
    { id: 'i1', walletId: 'w-cash', status: 'received', amount: 2500 },
    { id: 'i2', walletId: 'w-cash', status: 'pending', amount: 9000 }, // pending ignored
    { id: 'i3', walletId: 'w-bank', status: 'received', amount: 5000 }
  ];
  const withdrawals = [{ id: 'w1', walletId: 'w-cash', amount: 400 }];
  const transfers = [
    { id: 't1', fromWalletId: 'w-bank', toWalletId: 'w-cash', amount: 300 },
    { id: 't2', fromWalletId: 'w-cash', toWalletId: 'w-bank', amount: 150 }
  ];
  assert.equal(computeWalletBalance(wallet, incomes, withdrawals, transfers), 3250);
  assert.equal(
    computeAllWalletsTotal(
      [{ id: 'w-cash', initialBalance: 1000 }, { id: 'w-bank', initialBalance: 0 }],
      [...incomes, { id: 'orphan', walletId: 'deleted-wallet', status: 'received', amount: 400 }],
      withdrawals,
      transfers
    ),
    8100
  );
});

test('computeBudgetMetrics detects safe, warning, and exceeded statuses', () => {
  const budgets = [
    { id: 'b1', category: '__overall__', limit: 1000 },
    { id: 'b2', category: 'طعام وتسوق', limit: 500 },
    { id: 'b3', category: 'مواصلات وبنزين', limit: 1000 }
  ];
  const withdrawals = [
    { id: '1', reason: 'طعام وتسوق', amount: 600 },
    { id: '2', reason: 'مواصلات وبنزين', amount: 800 }
  ];
  const res = computeBudgetMetrics(budgets, withdrawals);
  assert.equal(res[0].status, 'exceeded');
  assert.equal(res[0].spent, 1400);
  assert.equal(res[1].status, 'exceeded');
  assert.equal(res[2].status, 'warning');
  assert.equal(res[2].pct, 80);
});

test('computeFinancialHealthScore stays bounded 20-100 and rewards healthy retention', () => {
  const strong = computeFinancialHealthScore({
    receivedTotal: 20000,
    totalWithdrawn: 5000,
    monthlyGoal: 15000,
    budgets: [{ id: 'b1', category: '__overall__', limit: 10000 }],
    withdrawals: [{ reason: '__overall__', amount: 5000 }],
    savingsGoals: [{ id: 's1' }],
    debts: []
  });
  assert.ok(strong.score >= 85 && strong.score <= 100);
  assert.equal(strong.label, 'ممتاز');

  const strained = computeFinancialHealthScore({
    receivedTotal: 5000,
    totalWithdrawn: 8000,
    monthlyGoal: 15000,
    budgets: [{ id: 'b1', category: '__overall__', limit: 3000 }],
    withdrawals: [{ reason: 'أخرى', amount: 8000 }],
    savingsGoals: [],
    debts: [{ type: 'owed_by_me', totalAmount: 25000, paidAmount: 0 }]
  });
  assert.ok(strained.score >= 20 && strained.score < 60);
});

test('computeZakat checks Nisab threshold accurately (85g gold)', () => {
  const below = computeZakat({ cash: 100000, goldGrams: 0, goldPricePerGram: 3750, receivables: 0, debts: 0 });
  assert.equal(below.nisab, 318750);
  assert.equal(below.isDue, false);
  assert.equal(below.zakatAmount, 0);

  const above = computeZakat({ cash: 400000, goldGrams: 0, goldPricePerGram: 3750, receivables: 0, debts: 0 });
  assert.equal(above.isDue, true);
  assert.equal(above.zakatAmount, 10000);
});

test('computeInstallmentPlan calculates principal, interest, and monthly payment', () => {
  const plan = computeInstallmentPlan({ totalPrice: 30000, downPayment: 6000, annualRate: 10, months: 12 });
  assert.equal(plan.principal, 24000);
  assert.equal(plan.totalInterest, 2400);
  assert.equal(plan.totalPayable, 26400);
  assert.equal(plan.monthlyPayment, 2200);
});

test('buildWhatsAppPaymentUrl normalizes Egyptian local phone numbers', () => {
  const url = buildWhatsAppPaymentUrl('01012345678', 'أحمد', 300, 'ج.م', 'ديسمبر');
  assert.ok(url.startsWith('https://wa.me/201012345678?text='));
});

test('parseNumberInput, normalizeDateString, and getProfileConfig handle Arabic numerals and profiles', () => {
  assert.equal(parseNumberInput('١٢,٥٠٠'), 12500);
  assert.equal(parseNumberInput('invalid'), 0);
  assert.equal(normalizeDateString('٢٠٢٦/١٢/٠٥'), '2026-12-05');
  assert.equal(getProfileConfig('freelancer').clientSingular, 'عميل');
  assert.equal(getProfileConfig('teacher').clientSingular, 'طالب');
  assert.equal(getProfileConfig('unknown').id, 'personal');
});

test('All USER_PROFILES, DEFAULT_WALLETS, CURRENCIES, and Design System tokens are complete and valid', () => {
  const profileKeys = ['personal', 'employee', 'freelancer', 'business', 'teacher'];
  for (const key of profileKeys) {
    const prof = USER_PROFILES[key];
    assert.ok(prof, `Missing profile: ${key}`);
    assert.ok(prof.label && prof.dashboardBadge && prof.heroSubtitle && prof.sourcesTitle && prof.sourcesSubtitle);
    assert.ok(prof.clientsLabel && prof.clientSingular && prof.groupLabel);
    assert.ok(prof.kpi && prof.kpi.netTitle && prof.kpi.expensesTitle && prof.kpi.tableTitle, `Missing KPI labels: ${key}`);
    assert.equal(typeof prof.enableClients, 'boolean');
    assert.ok(Array.isArray(prof.defaultJobs) && prof.defaultJobs.length >= 3);
    assert.ok(Array.isArray(prof.groupPresets) && prof.groupPresets.length >= 2);
  }
  assert.equal(USER_PROFILES.employee.enableClients, false);
  assert.equal(USER_PROFILES.personal.enableClients, false);
  assert.equal(USER_PROFILES.freelancer.enableClients, true);
  assert.equal(USER_PROFILES.business.enableClients, true);
  assert.equal(USER_PROFILES.teacher.enableClients, true);
  assert.ok(!USER_PROFILES.business.defaultJobs.some((j) => j.category === 'center' || j.title.includes('طلبة')));
  assert.ok(!USER_PROFILES.employee.defaultJobs.some((j) => j.category === 'center' || j.type === 'students'));
  assert.ok(DEFAULT_WALLETS.length >= 3);
  assert.ok(CURRENCIES.some((c) => c.code === 'EGP'));

  assert.ok(DS.surfaces.heroVault.includes('ds-hero-vault'));
  assert.ok(DS.buttons.primary.includes('btn-shine'));
  assert.ok(DS.typography.kpi.includes('sensitive-amount'));
  assert.ok(DS.badges.success && DS.badges.warning && DS.badges.danger && DS.badges.info);
});

test('Edge cases for WhatsApp reminder and zero-limit budgets', () => {
  assert.equal(buildWhatsAppPaymentUrl('', 'عميل', 100), '');
  assert.ok(buildWhatsAppPaymentUrl('+966501234567', 'سارة', 500, 'ر.س', 'يناير').startsWith('https://wa.me/966501234567'));
  const zeroBudget = computeBudgetMetrics([{ id: 'b0', category: '__overall__', limit: 0 }], [{ reason: 'أخرى', amount: 100 }]);
  assert.equal(zeroBudget[0].pct, 0);
  assert.equal(zeroBudget[0].status, 'safe');
});
