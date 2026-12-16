import React, { useState, useMemo } from 'react';
import {
  Wallet,
  Plus,
  ArrowLeftRight,
  Edit2,
  Trash2,
  PiggyBank,
  Target,
  TrendingUp,
  Calendar,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Save
} from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import CategoryIcon from './CategoryIcon';
import { WALLET_TYPES, GOAL_COLORS, parseNumberInput } from '../constants';

export default function WalletsPage({
  wallets = [],
  transfers = [],
  savingsGoals = [],
  incomes = [],
  withdrawals = [],
  currency,
  onSaveWallet,
  onDeleteWallet,
  onSaveTransfer,
  onDeleteTransfer,
  onSaveGoalItem,
  onDeleteGoalItem,
  openConfirm,
  showToast
}) {
  // Wallet modal state
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState('cash');
  const [wInitial, setWInitial] = useState('0');
  const [wNotes, setWNotes] = useState('');

  // Transfer modal state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [tFrom, setTFrom] = useState('');
  const [tTo, setTTo] = useState('');
  const [tAmount, setTAmount] = useState('');
  const [tDate, setTDate] = useState(new Date().toISOString().split('T')[0]);
  const [tNotes, setTNotes] = useState('');

  // Savings goal modal state
  const [isGoalFormOpen, setIsGoalFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [gTitle, setGTitle] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('0');
  const [gDeadline, setGDeadline] = useState('');
  const [gColor, setGColor] = useState(GOAL_COLORS[0]);
  const [gNotes, setGNotes] = useState('');

  // Quick deposit/withdraw modal for a goal
  const [goalActionTarget, setGoalActionTarget] = useState(null); // { goal, mode: 'deposit' | 'withdraw' }
  const [goalDeltaAmount, setGoalDeltaAmount] = useState('');

  const createId = (prefix) =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `${prefix}-${crypto.randomUUID()}`
      : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Compute live balance for each wallet
  const walletsWithBalance = useMemo(() => {
    return wallets.map((w) => {
      const initBal = parseFloat(w.initialBalance) || 0;
      const incSum = incomes
        .filter((i) => i.status === 'received' && i.walletId === w.id)
        .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
      const wthSum = withdrawals
        .filter((x) => x.walletId === w.id)
        .reduce((s, x) => s + (parseFloat(x.amount) || 0), 0);
      const trIn = transfers
        .filter((t) => t.toWalletId === w.id)
        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
      const trOut = transfers
        .filter((t) => t.fromWalletId === w.id)
        .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);

      const currentBalance = initBal + incSum - wthSum + trIn - trOut;
      const meta = WALLET_TYPES.find((t) => t.id === w.type) || WALLET_TYPES[0];
      return {
        ...w,
        currentBalance,
        incSum,
        wthSum,
        icon: meta.icon,
        typeLabel: meta.label,
        resolvedColor: w.color || meta.color
      };
    });
  }, [wallets, incomes, withdrawals, transfers]);

  const totalWalletsBalance = useMemo(
    () => walletsWithBalance.reduce((s, w) => s + w.currentBalance, 0),
    [walletsWithBalance]
  );

  const totalSavedInGoals = useMemo(
    () => savingsGoals.reduce((s, g) => s + (parseFloat(g.currentAmount) || 0), 0),
    [savingsGoals]
  );

  const totalTargetGoals = useMemo(
    () => savingsGoals.reduce((s, g) => s + (parseFloat(g.targetAmount) || 0), 0),
    [savingsGoals]
  );

  const openAddWallet = () => {
    setEditingWallet(null);
    setWName('');
    setWType('cash');
    setWInitial('0');
    setWNotes('');
    setIsWalletModalOpen(true);
  };

  const openEditWallet = (wallet) => {
    setEditingWallet(wallet);
    setWName(wallet.name || '');
    setWType(wallet.type || 'cash');
    setWInitial(String(wallet.initialBalance ?? 0));
    setWNotes(wallet.notes || '');
    setIsWalletModalOpen(true);
  };

  const handleWalletSubmit = (e) => {
    e.preventDefault();
    if (!wName.trim()) {
      showToast('يرجى كتابة اسم المحفظة أو الحساب', 'error');
      return;
    }
    const meta = WALLET_TYPES.find((t) => t.id === wType) || WALLET_TYPES[0];
    onSaveWallet({
      id: editingWallet ? editingWallet.id : createId('wal'),
      name: wName.trim(),
      type: wType,
      initialBalance: parseNumberInput(wInitial),
      color: editingWallet?.color || meta.color,
      notes: wNotes.trim()
    });
    setIsWalletModalOpen(false);
  };

  const openTransferModal = () => {
    if (wallets.length < 2) {
      showToast('أضف محفظتين على الأقل لإجراء تحويل بينهما.', 'info');
      return;
    }
    setTFrom(wallets[0]?.id || '');
    setTTo(wallets[1]?.id || '');
    setTAmount('');
    setTDate(new Date().toISOString().split('T')[0]);
    setTNotes('');
    setIsTransferModalOpen(true);
  };

  const handleTransferSubmit = (e) => {
    e.preventDefault();
    const parsed = parseNumberInput(tAmount);
    if (!tFrom || !tTo || tFrom === tTo) {
      showToast('اختر محفظتين مختلفتين للتحويل بينهما', 'error');
      return;
    }
    if (parsed <= 0) {
      showToast('أدخل مبلغ تحويل صحيح أكبر من صفر', 'error');
      return;
    }
    onSaveTransfer({
      id: createId('trf'),
      fromWalletId: tFrom,
      toWalletId: tTo,
      amount: parsed,
      date: tDate || new Date().toISOString().split('T')[0],
      notes: tNotes.trim()
    });
    setIsTransferModalOpen(false);
  };

  const openAddGoalForm = () => {
    setEditingGoal(null);
    setGTitle('');
    setGTarget('');
    setGCurrent('0');
    setGDeadline('');
    setGColor(GOAL_COLORS[savingsGoals.length % GOAL_COLORS.length]);
    setGNotes('');
    setIsGoalFormOpen(true);
  };

  const openEditGoalForm = (goal) => {
    setEditingGoal(goal);
    setGTitle(goal.title || '');
    setGTarget(String(goal.targetAmount || ''));
    setGCurrent(String(goal.currentAmount || 0));
    setGDeadline(goal.deadline || '');
    setGColor(goal.color || GOAL_COLORS[0]);
    setGNotes(goal.notes || '');
    setIsGoalFormOpen(true);
  };

  const handleGoalFormSubmit = (e) => {
    e.preventDefault();
    const target = parseNumberInput(gTarget);
    const current = Math.max(0, parseNumberInput(gCurrent));
    if (!gTitle.trim() || target <= 0) {
      showToast('أدخل اسم الهدف ومبلغاً مستهدفاً أكبر من صفر', 'error');
      return;
    }
    onSaveGoalItem({
      id: editingGoal ? editingGoal.id : createId('sav'),
      title: gTitle.trim(),
      targetAmount: target,
      currentAmount: current,
      deadline: gDeadline,
      color: gColor,
      notes: gNotes.trim()
    });
    setIsGoalFormOpen(false);
  };

  const handleGoalDeltaSubmit = (e) => {
    e.preventDefault();
    if (!goalActionTarget) return;
    const delta = parseNumberInput(goalDeltaAmount);
    if (delta <= 0) {
      showToast('أدخل مبلغاً أكبر من صفر', 'error');
      return;
    }
    const { goal, mode } = goalActionTarget;
    const prevVal = parseFloat(goal.currentAmount) || 0;
    const nextVal = mode === 'deposit' ? prevVal + delta : Math.max(0, prevVal - delta);
    onSaveGoalItem({
      ...goal,
      currentAmount: nextVal
    });
    setGoalActionTarget(null);
    setGoalDeltaAmount('');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Overview Header */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white p-5 sm:p-6 shadow-lg shadow-emerald-600/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold bg-white/15 px-3 py-1 rounded-full flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" />
              إجمالي أرصدة المحافظ والحسابات
            </span>
            <span className="text-xs opacity-90">{wallets.length} حسابات</span>
          </div>
          <div className="text-3xl sm:text-4xl font-black tracking-tight">
            {totalWalletsBalance.toLocaleString('ar-EG')} <span className="text-base font-bold opacity-90">{currency.symbol}</span>
          </div>
          <p className="text-xs text-emerald-100 mt-2">
            يشمل الرصيد الافتتاحي + الإيرادات المستلمة - المصروفات المرتبطة بكل محفظة
          </p>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full flex items-center gap-1.5">
              <PiggyBank className="w-3.5 h-3.5" />
              إجمالي المدخرات في الأهداف
            </span>
            <span className="text-xs text-slate-500">{savingsGoals.length} أهداف ادخار</span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {totalSavedInGoals.toLocaleString('ar-EG')}{' '}
            <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{currency.symbol}</span>
            {totalTargetGoals > 0 && (
              <span className="text-xs font-medium text-slate-400 mr-2">
                من أصل {totalTargetGoals.toLocaleString('ar-EG')} {currency.symbol}
              </span>
            )}
          </div>
          <div className="mt-3 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
              style={{
                width: `${totalTargetGoals > 0 ? Math.min(100, Math.round((totalSavedInGoals / totalTargetGoals) * 100)) : 0}%`
              }}
            />
          </div>
        </div>
      </div>

      {/* Section 1: Wallets */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-500" />
              <span>المحافظ والحسابات المالية</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تابع رصيد الكاش والبنك والمحافظ الإلكترونية وحوّل بينهم بسهولة
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openTransferModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 transition active:scale-95"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>تحويل بين المحافظ</span>
            </button>
            <button
              type="button"
              onClick={openAddWallet}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة محفظة</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {walletsWithBalance.map((w) => (
            <div
              key={w.id}
              className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition relative overflow-hidden"
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${w.resolvedColor}18`, color: w.resolvedColor }}
                  >
                    <CategoryIcon name={w.icon} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{w.name}</h3>
                    <span className="text-[11px] text-slate-400">{w.typeLabel}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditWallet(w)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    title="تعديل"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {wallets.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: 'حذف المحفظة',
                          message: `هل تريد حذف "${w.name}"؟ ستبقى العمليات القديمة محفوظة في السجل.`,
                          confirmText: 'حذف',
                          isDanger: true,
                          onConfirm: () => onDeleteWallet(w.id)
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      title="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <span className="text-[11px] text-slate-400 block">الرصيد الحالي</span>
                <div className={`text-2xl font-black ${w.currentBalance < 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>
                  {w.currentBalance.toLocaleString('ar-EG')}{' '}
                  <span className="text-xs font-bold text-slate-500">{currency.symbol}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  +{w.incSum.toLocaleString('ar-EG')}
                </span>
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  -{w.wthSum.toLocaleString('ar-EG')}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Transfers */}
        {transfers.length > 0 && (
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-blue-500" />
              <span>سجل التحويلات بين المحافظ ({transfers.length})</span>
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {[...transfers]
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                .map((t) => {
                  const fromName = wallets.find((w) => w.id === t.fromWalletId)?.name || 'محفظة محذوفة';
                  const toName = wallets.find((w) => w.id === t.toWalletId)?.name || 'محفظة محذوفة';
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">
                          من <span className="text-rose-600 dark:text-rose-400">{fromName}</span> ⬅️ إلى{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">{toName}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {t.date} {t.notes ? `• ${t.notes}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-black text-blue-600 dark:text-blue-400">
                          {(parseFloat(t.amount) || 0).toLocaleString('ar-EG')} {currency.symbol}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteTransfer(t.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition"
                          title="حذف التحويل"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Savings Goals */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <PiggyBank className="w-5 h-5 text-indigo-500" />
              <span>أهداف الادخار وصناديق التوفير</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              خطط لأهدافك (صندوق طوارئ، سفر، سيارة، شراء جهاز) وتابع نسبة الإنجاز
            </p>
          </div>
          <button
            type="button"
            onClick={openAddGoalForm}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>هدف ادخار جديد</span>
          </button>
        </div>

        {savingsGoals.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
            <PiggyBank className="w-10 h-10 text-indigo-400 mx-auto mb-2 opacity-80" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              لم تضف أي أهداف ادخار بعد
            </p>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              ابدأ بإنشاء هدف مثل "صندوق طوارئ" أو "ادخار سنوي" وتابع تقدمك شهرياً
            </p>
            <button
              type="button"
              onClick={openAddGoalForm}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition"
            >
              + إضافة أول هدف
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savingsGoals.map((goal) => {
              const target = parseFloat(goal.targetAmount) || 0;
              const current = parseFloat(goal.currentAmount) || 0;
              const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
              const remaining = Math.max(0, target - current);
              const isDone = pct >= 100;

              return (
                <div
                  key={goal.id}
                  className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${goal.color || '#6366f1'}20`, color: goal.color || '#6366f1' }}
                      >
                        {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{goal.title}</h3>
                        {goal.deadline && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            موعد مستهدف: {goal.deadline}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditGoalForm(goal)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openConfirm({
                            title: 'حذف هدف الادخار',
                            message: `هل تريد حذف هدف "${goal.title}"؟`,
                            confirmText: 'حذف',
                            isDanger: true,
                            onConfirm: () => onDeleteGoalItem(goal.id)
                          })
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between text-xs mb-1.5">
                      <span className="font-black text-slate-900 dark:text-white">
                        {current.toLocaleString('ar-EG')} / {target.toLocaleString('ar-EG')} {currency.symbol}
                      </span>
                      <span
                        className="font-black px-2 py-0.5 rounded-full text-[11px]"
                        style={{ backgroundColor: `${goal.color || '#6366f1'}20`, color: goal.color || '#6366f1' }}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: goal.color || '#6366f1' }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {isDone
                        ? '🎉 ما شاء الله! حققت الهدف بالكامل'
                        : `المتبقي للوصول للهدف: ${remaining.toLocaleString('ar-EG')} ${currency.symbol}`}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGoalDeltaAmount('');
                        setGoalActionTarget({ goal, mode: 'deposit' });
                      }}
                      className="flex-1 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-100 transition"
                    >
                      + إيداع
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGoalDeltaAmount('');
                        setGoalActionTarget({ goal, mode: 'withdraw' });
                      }}
                      className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition"
                    >
                      - سحب
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Wallet Modal */}
      <ModalWrapper isOpen={isWalletModalOpen} onClose={() => setIsWalletModalOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {editingWallet ? 'تعديل المحفظة' : 'إضافة محفظة أو حساب جديد'}
          </h3>
          <button type="button" onClick={() => setIsWalletModalOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleWalletSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم المحفظة *</label>
            <input
              type="text"
              required
              placeholder="مثال: حساب البنك الأهلي، فودافون كاش..."
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">النوع</label>
            <select
              value={wType}
              onChange={(e) => setWType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {WALLET_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              الرصيد الافتتاحي ({currency.symbol})
            </label>
            <input
              type="number"
              step="any"
              value={wInitial}
              onChange={(e) => setWInitial(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ملاحظات</label>
            <input
              type="text"
              placeholder="اختياري"
              value={wNotes}
              onChange={(e) => setWNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition flex items-center justify-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            <span>حفظ المحفظة</span>
          </button>
        </form>
      </ModalWrapper>

      {/* Transfer Modal */}
      <ModalWrapper isOpen={isTransferModalOpen} onClose={() => setIsTransferModalOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">تحويل رصيد بين المحافظ</h3>
          <button type="button" onClick={() => setIsTransferModalOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleTransferSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">من محفظة</label>
              <select
                value={tFrom}
                onChange={(e) => setTFrom(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">إلى محفظة</label>
              <select
                value={tTo}
                onChange={(e) => setTTo(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المبلغ ({currency.symbol})</label>
              <input
                type="number"
                step="any"
                min="1"
                required
                placeholder="مثال: 1000"
                value={tAmount}
                onChange={(e) => setTAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">التاريخ</label>
              <input
                type="date"
                required
                value={tDate}
                onChange={(e) => setTDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ملاحظة</label>
            <input
              type="text"
              placeholder="مثال: سحب من ATM للكاش"
              value={tNotes}
              onChange={(e) => setTNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition"
          >
            تنفيذ التحويل الآن
          </button>
        </form>
      </ModalWrapper>

      {/* Savings Goal Modal */}
      <ModalWrapper isOpen={isGoalFormOpen} onClose={() => setIsGoalFormOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {editingGoal ? 'تعديل هدف الادخار' : 'إضافة هدف ادخار جديد'}
          </h3>
          <button type="button" onClick={() => setIsGoalFormOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleGoalFormSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم الهدف *</label>
            <input
              type="text"
              required
              placeholder="مثال: صندوق طوارئ، لابتوب، سفر..."
              value={gTitle}
              onChange={(e) => setGTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المبلغ المستهدف *</label>
              <input
                type="number"
                step="any"
                min="1"
                required
                placeholder="50000"
                value={gTarget}
                onChange={(e) => setGTarget(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المبلغ المدخر حالياً</label>
              <input
                type="number"
                step="any"
                min="0"
                value={gCurrent}
                onChange={(e) => setGCurrent(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">الموعد المستهدف (اختياري)</label>
            <input
              type="date"
              value={gDeadline}
              onChange={(e) => setGDeadline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">لون التمييز</label>
            <div className="flex items-center gap-2">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setGColor(c)}
                  className={`w-7 h-7 rounded-full transition ${gColor === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-70'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow transition"
          >
            حفظ هدف الادخار
          </button>
        </form>
      </ModalWrapper>

      {/* Deposit / Withdraw Goal Modal */}
      <ModalWrapper isOpen={!!goalActionTarget} onClose={() => setGoalActionTarget(null)} maxWidth="max-w-sm" className="p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          {goalActionTarget?.mode === 'deposit' ? 'إيداع في هدف الادخار' : 'سحب من هدف الادخار'}
        </h3>
        <p className="text-xs text-slate-500 mb-4">{goalActionTarget?.goal?.title}</p>
        <form onSubmit={handleGoalDeltaSubmit} className="space-y-3">
          <input
            type="number"
            step="any"
            min="1"
            required
            autoFocus
            placeholder={`المبلغ (${currency.symbol})`}
            value={goalDeltaAmount}
            onChange={(e) => setGoalDeltaAmount(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className={`w-full py-2.5 rounded-xl text-white text-xs font-bold shadow transition ${
              goalActionTarget?.mode === 'deposit' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            تأكيد العملية
          </button>
        </form>
      </ModalWrapper>
    </div>
  );
}
