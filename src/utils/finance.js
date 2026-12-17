// Core pure financial calculation & formatting utilities for Raseedi

export const computeWalletBalance = (wallet, incomes = [], withdrawals = [], transfers = []) => {
  if (!wallet) return 0;
  const initBal = parseFloat(wallet.initialBalance) || 0;
  const incSum = incomes
    .filter((i) => i && i.status === 'received' && i.walletId === wallet.id)
    .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
  const wthSum = withdrawals
    .filter((w) => w && w.walletId === wallet.id)
    .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);
  const trIn = transfers
    .filter((t) => t && t.toWalletId === wallet.id)
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  const trOut = transfers
    .filter((t) => t && t.fromWalletId === wallet.id)
    .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
  return initBal + incSum - wthSum + trIn - trOut;
};

export const computeAllWalletsTotal = (wallets = [], incomes = [], withdrawals = []) => {
  const initTotal = wallets.reduce((s, w) => s + (parseFloat(w?.initialBalance) || 0), 0);
  const incTotal = incomes
    .filter((i) => i && i.status === 'received' && i.walletId)
    .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
  const wthTotal = withdrawals
    .filter((w) => w && w.walletId)
    .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);
  return initTotal + incTotal - wthTotal;
};

export const computeBudgetMetrics = (budgets = [], withdrawals = []) => {
  const totalSpent = withdrawals.reduce((s, w) => s + (parseFloat(w?.amount) || 0), 0);
  return budgets.map((b) => {
    const spent =
      b.category === '__overall__'
        ? totalSpent
        : withdrawals
            .filter((w) => (w.reason || '').trim() === b.category)
            .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);
    const lim = parseFloat(b.limit) || 0;
    const pct = lim > 0 ? Math.round((spent / lim) * 100) : 0;
    const remaining = lim - spent;
    const status = pct >= 100 ? 'exceeded' : pct >= 75 ? 'warning' : 'safe';
    return { ...b, spent, pct, remaining, status };
  });
};

export const computeFinancialHealthScore = ({
  receivedTotal = 0,
  totalWithdrawn = 0,
  monthlyGoal = 0,
  budgets = [],
  withdrawals = [],
  savingsGoals = [],
  debts = []
}) => {
  let score = 55;
  if (receivedTotal > 0) {
    const retention = (receivedTotal - totalWithdrawn) / receivedTotal;
    if (retention >= 0.35) score += 20;
    else if (retention >= 0.15) score += 12;
    else if (retention < 0) score -= 15;
  }
  if (monthlyGoal > 0 && receivedTotal >= monthlyGoal) score += 10;
  if (savingsGoals.length > 0) score += 8;

  const budgetRows = computeBudgetMetrics(budgets, withdrawals);
  const exceeded = budgetRows.some((b) => b.status === 'exceeded');
  if (exceeded) score -= 12;
  else if (budgets.length > 0) score += 7;

  const activeDebt = debts
    .filter((d) => d.type === 'owed_by_me')
    .reduce((s, d) => s + Math.max(0, (parseFloat(d.totalAmount) || 0) - (parseFloat(d.paidAmount) || 0)), 0);
  if (receivedTotal > 0 && activeDebt > receivedTotal * 2) score -= 10;

  score = Math.max(20, Math.min(100, Math.round(score)));
  const label = score >= 80 ? 'ممتاز' : score >= 60 ? 'جيد ومستقر' : 'يحتاج متابعة';
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : '#f59e0b';
  return { score, label, color };
};

export const computeZakat = ({ cash = 0, goldGrams = 0, goldPricePerGram = 3750, receivables = 0, debts = 0 }) => {
  const goldValue = Math.max(0, goldGrams) * Math.max(0, goldPricePerGram);
  const netWealth = Math.max(0, cash + goldValue + receivables - debts);
  const nisab = 85 * Math.max(0, goldPricePerGram);
  const isDue = nisab > 0 && netWealth >= nisab;
  const zakatAmount = isDue ? Math.round(netWealth * 0.025) : 0;
  return { netWealth, nisab, isDue, zakatAmount };
};

export const computeInstallmentPlan = ({ totalPrice = 0, downPayment = 0, annualRate = 0, months = 1 }) => {
  const principal = Math.max(0, totalPrice - downPayment);
  const safeRate = Math.max(0, annualRate);
  const safeMonths = Math.max(1, Math.round(months));
  const totalInterest = Math.round(principal * (safeRate / 100) * (safeMonths / 12));
  const totalPayable = principal + totalInterest;
  const monthlyPayment = Math.round(totalPayable / safeMonths);
  return { principal, totalInterest, totalPayable, monthlyPayment, months: safeMonths };
};

export const buildWhatsAppPaymentUrl = (phone = '', clientName = '', fee = 0, currencySymbol = 'ج.م', monthName = '') => {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  let normalized = digits.replace(/^\+/, '');
  if (normalized.startsWith('01') && normalized.length === 11) {
    normalized = `2${normalized}`;
  }
  const msg = `مرحباً ${clientName}، تذكير لطيف بموعد سداد اشتراك شهر ${monthName} بقيمة ${Number(fee || 0).toLocaleString('ar-EG')} ${currencySymbol}. شكراً لتعاونكم!`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
};
