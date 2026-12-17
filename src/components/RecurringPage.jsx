import React, { useState, useMemo } from 'react';
import {
  Repeat,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Calendar,
  X
} from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import { CATEGORIES, WITHDRAWAL_REASONS, parseNumberInput } from '../constants';

export default function RecurringPage({
  recurringBills = [],
  wallets = [],
  selectedMonth = '',
  currentMonthName = '',
  currency,
  onSaveRecurring,
  onDeleteRecurring,
  onPostRecurringItem,
  onPostAllDueRecurring,
  openConfirm,
  showToast
}) {
  const [filterType, setFilterType] = useState('all'); // all, income, expense
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [type, setType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryOrReason, setCategoryOrReason] = useState(WITHDRAWAL_REASONS[2]);
  const [walletId, setWalletId] = useState('');
  const [dayOfMonth, setDayOfMonth] = useState('1');

  const stats = useMemo(() => {
    const activeItems = recurringBills.filter((r) => r.isActive !== false);
    const monthlyIncome = activeItems
      .filter((r) => r.type === 'income')
      .reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
    const monthlyExpense = activeItems
      .filter((r) => r.type === 'expense')
      .reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
    const dueCount = activeItems.filter((r) => r.lastPostedMonth !== selectedMonth).length;
    return { monthlyIncome, monthlyExpense, netRecurring: monthlyIncome - monthlyExpense, dueCount };
  }, [recurringBills, selectedMonth]);

  const filteredList = useMemo(() => {
    return recurringBills.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      return true;
    });
  }, [recurringBills, filterType]);

  const openAdd = () => {
    setEditingItem(null);
    setType('expense');
    setTitle('');
    setAmount('');
    setCategoryOrReason(WITHDRAWAL_REASONS[2]);
    setWalletId(wallets[0]?.id || '');
    setDayOfMonth('1');
    setIsModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setType(item.type || 'expense');
    setTitle(item.title || '');
    setAmount(String(item.amount || ''));
    setCategoryOrReason(item.categoryOrReason || (item.type === 'income' ? 'salary' : WITHDRAWAL_REASONS[2]));
    setWalletId(item.walletId || '');
    setDayOfMonth(String(item.dayOfMonth || 1));
    setIsModalOpen(true);
  };

  const handleTypeSwitch = (nextType) => {
    setType(nextType);
    setCategoryOrReason(nextType === 'income' ? 'salary' : WITHDRAWAL_REASONS[2]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = parseNumberInput(amount);
    if (!title.trim() || parsed <= 0) {
      showToast('أدخل اسم البند ومبلغاً صحيحاً أكبر من صفر', 'error');
      return;
    }
    const day = Math.min(28, Math.max(1, parseInt(dayOfMonth, 10) || 1));
    const id = editingItem
      ? editingItem.id
      : typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `rec-${crypto.randomUUID()}`
        : `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    onSaveRecurring({
      id,
      type,
      title: title.trim(),
      amount: parsed,
      categoryOrReason,
      walletId: walletId || null,
      dayOfMonth: day,
      isActive: editingItem ? editingItem.isActive !== false : true,
      lastPostedMonth: editingItem?.lastPostedMonth || ''
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-md shadow-teal-500/20">
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              الفواتير والالتزامات الدورية التلقائية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              احفظ رواتبك الثابتة وإيجارك وفواتيرك واشتراكاتك الشهرية ورحّلها لشهر {currentMonthName} بضغطة زر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {stats.dueCount > 0 && (
            <button
              type="button"
              onClick={onPostAllDueRecurring}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 transition active:scale-95"
            >
              <Zap className="w-4 h-4" />
              <span>ترحيل المستحق ({stats.dueCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة بند دوري</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-emerald-600 flex items-center gap-1 mb-1">
            <ArrowUpRight className="w-4 h-4" />
            دخل دوري متكرر
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white sensitive-amount tabular-nums">
            {stats.monthlyIncome.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-rose-600 flex items-center gap-1 mb-1">
            <ArrowDownRight className="w-4 h-4" />
            فواتير واشتراكات دورية
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white sensitive-amount tabular-nums">
            {stats.monthlyExpense.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-xs font-bold text-slate-500 block mb-1">صافي التدفق الدوري الشهري</span>
          <div className={`text-2xl font-black sensitive-amount tabular-nums ${stats.netRecurring >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {stats.netRecurring >= 0 ? '+' : ''}
            {stats.netRecurring.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {[
          { id: 'all', label: 'الكل' },
          { id: 'income', label: 'دخل ثابت' },
          { id: 'expense', label: 'فواتير ومصروفات' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterType(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              filterType === f.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filteredList.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <Repeat className="w-10 h-10 text-teal-400 mx-auto mb-2 opacity-80" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            لا توجد التزامات أو رواتب دورية محفوظة بعد
          </p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            أضف راتبك الثابت أو فواتيرك الشهرية (إيجار، نت، كهرباء، اشتراكات) لترحيلها كل شهر في ثوانٍ
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-500 transition"
          >
            + إضافة أول بند دوري
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((item) => {
            const isPostedThisMonth = item.lastPostedMonth === selectedMonth;
            const walletName = wallets.find((w) => w.id === item.walletId)?.name;
            const catLabel =
              item.type === 'income'
                ? CATEGORIES.find((c) => c.id === item.categoryOrReason)?.name || item.categoryOrReason
                : item.categoryOrReason;

            return (
              <div
                key={item.id}
                className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          item.type === 'income'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {item.type === 'income' ? 'دخل شهري' : 'مصروف / فاتورة'}
                      </span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> يوم {item.dayOfMonth || 1} من كل شهر
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{item.title}</h3>
                    <p className="text-[11px] text-slate-400">
                      {catLabel} {walletName ? `• ${walletName}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: 'حذف البند الدوري',
                          message: `هل تريد حذف "${item.title}" من القائمة الدورية؟`,
                          confirmText: 'حذف',
                          isDanger: true,
                          onConfirm: () => onDeleteRecurring(item.id)
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className={`text-lg font-black sensitive-amount tabular-nums ${item.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {(parseFloat(item.amount) || 0).toLocaleString('ar-EG')} <span className="text-xs font-bold">{currency.symbol}</span>
                  </div>

                  {isPostedThisMonth ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-xl">
                      <CheckCircle2 className="w-3.5 h-3.5" /> تم ترحيله لشهر {currentMonthName}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPostRecurringItem(item)}
                      className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow-sm transition active:scale-95"
                    >
                      ترحيل لشهر {currentMonthName}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <ModalWrapper isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {editingItem ? 'تعديل بند دوري' : 'إضافة معاملة دورية شهرية'}
          </h3>
          <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2 rounded-lg transition ${type === 'expense' ? 'bg-white dark:bg-slate-700 text-rose-600 shadow-sm' : 'text-slate-500'}`}
            >
              مصروف / فاتورة
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`py-2 rounded-lg transition ${type === 'income' ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm' : 'text-slate-500'}`}
            >
              دخل ثابت
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم البند *</label>
            <input
              type="text"
              required
              placeholder={type === 'income' ? 'مثال: الراتب الشهري' : 'مثال: فاتورة الإنترنت، إيجار...'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المبلغ ({currency.symbol}) *</label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">يوم الاستحقاق بالشهر</label>
              <input
                type="number"
                min="1"
                max="28"
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {type === 'income' ? 'فئة الدخل' : 'سبب / بند المصروف'}
            </label>
            <select
              value={categoryOrReason}
              onChange={(e) => setCategoryOrReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
            >
              {type === 'income'
                ? CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)
                : WITHDRAWAL_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {wallets.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المحفظة المرتبطة</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="">-- بدون تحديد --</option>
                {wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          )}

          <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition">
            حفظ البند الدوري
          </button>
        </form>
      </ModalWrapper>
    </div>
  );
}
