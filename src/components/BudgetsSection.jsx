import React, { useState, useMemo } from 'react';
import { ShieldAlert, Plus, Edit2, Trash2, CheckCircle2, AlertTriangle, X, Gauge } from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import { WITHDRAWAL_REASONS, parseNumberInput } from '../constants';

const OVERALL_BUDGET_KEY = '__overall__';

export default function BudgetsSection({
  budgets = [],
  withdrawals = [],
  currentMonthName = '',
  currency,
  onSaveBudget,
  onDeleteBudget,
  showToast
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [category, setCategory] = useState(OVERALL_BUDGET_KEY);
  const [limit, setLimit] = useState('');

  const totalSpent = useMemo(
    () => withdrawals.reduce((s, w) => s + (parseFloat(w.amount) || 0), 0),
    [withdrawals]
  );

  const budgetRows = useMemo(() => {
    return budgets.map((b) => {
      const spent =
        b.category === OVERALL_BUDGET_KEY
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
  }, [budgets, withdrawals, totalSpent]);

  const openAdd = () => {
    setEditingBudget(null);
    setCategory(budgets.some((b) => b.category === OVERALL_BUDGET_KEY) ? WITHDRAWAL_REASONS[0] : OVERALL_BUDGET_KEY);
    setLimit('');
    setIsModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingBudget(b);
    setCategory(b.category);
    setLimit(String(b.limit || ''));
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedLimit = parseNumberInput(limit);
    if (parsedLimit <= 0) {
      showToast('أدخل حد ميزانية صحيح أكبر من صفر', 'error');
      return;
    }
    const existingSameCat = budgets.find((b) => b.category === category && b.id !== editingBudget?.id);
    const id = editingBudget
      ? editingBudget.id
      : existingSameCat
        ? existingSameCat.id
        : `bdg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    onSaveBudget({
      id,
      category,
      limit: parsedLimit
    });
    setIsModalOpen(false);
  };

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              حدود الصرف والميزانية الشهرية ({currentMonthName})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ضع سقفا لمصروفاتك الكلية أو لكل بند مع تنبيه فوري عند الاقتراب من الحد
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>تحديد ميزانية</span>
        </button>
      </div>

      {budgetRows.length === 0 ? (
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500">
          لم تحدد ميزانية شهرية بعد — اضغط "تحديد ميزانية" لضبط حد الصرف الشهري ومتابعة التزامك به.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {budgetRows.map((b) => {
            const label = b.category === OVERALL_BUDGET_KEY ? 'الميزانية الكلية للمصروفات' : b.category;
            return (
              <div
                key={b.id}
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  b.status === 'exceeded'
                    ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/70'
                    : b.status === 'warning'
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800/70'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="p-1 rounded-lg text-slate-400 hover:text-amber-600 transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBudget(b.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-black text-slate-900 dark:text-white">
                    {b.spent.toLocaleString('ar-EG')} / {b.limit.toLocaleString('ar-EG')} {currency.symbol}
                  </span>
                  <span
                    className={`font-bold text-[11px] flex items-center gap-1 ${
                      b.status === 'exceeded'
                        ? 'text-rose-600 dark:text-rose-400'
                        : b.status === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {b.status === 'exceeded' ? <ShieldAlert className="w-3.5 h-3.5" /> : b.status === 'warning' ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    {b.pct}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-white/80 dark:bg-slate-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      b.status === 'exceeded' ? 'bg-rose-500' : b.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, b.pct)}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {b.remaining >= 0
                    ? `متبقي لك ${b.remaining.toLocaleString('ar-EG')} ${currency.symbol} ضمن الحد`
                    : `تجاوزت الميزانية بمقدار ${Math.abs(b.remaining).toLocaleString('ar-EG')} ${currency.symbol}`}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <ModalWrapper isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {editingBudget ? 'تعديل الميزانية' : 'ضبط حد صرف شهري'}
          </h3>
          <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">البند / الفئة</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={!!editingBudget}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value={OVERALL_BUDGET_KEY}>الميزانية الكلية لكل المصروفات</option>
              {WITHDRAWAL_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              الحد الأقصى الشهري ({currency.symbol}) *
            </label>
            <input
              type="number"
              step="any"
              min="1"
              required
              placeholder="مثال: 5000"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition"
          >
            حفظ الميزانية
          </button>
        </form>
      </ModalWrapper>
    </section>
  );
}
