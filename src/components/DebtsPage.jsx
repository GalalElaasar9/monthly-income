import React, { useState, useMemo } from 'react';
import {
  Scale,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Calendar
} from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import { parseNumberInput } from '../constants';

export default function DebtsPage({
  debts = [],
  wallets = [],
  currency,
  onSaveDebt,
  onDeleteDebt,
  onRecordDebtPayment,
  openConfirm,
  showToast
}) {
  const [filter, setFilter] = useState('all'); // all, owed_by_me, owed_to_me, settled
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);

  const [type, setType] = useState('owed_by_me');
  const [title, setTitle] = useState('');
  const [personName, setPersonName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('0');
  const [dueDate, setDueDate] = useState('');
  const [isInstallment, setIsInstallment] = useState(false);
  const [notes, setNotes] = useState('');

  // Quick payment modal
  const [payingDebt, setPayingDebt] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentWalletId, setPaymentWalletId] = useState('');
  const [recordInLedger, setRecordInLedger] = useState(true);

  const stats = useMemo(() => {
    let totalOwedByMe = 0;
    let totalOwedToMe = 0;
    let dueSoonCount = 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const in7DaysStr = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    debts.forEach((d) => {
      const remaining = Math.max(0, (parseFloat(d.totalAmount) || 0) - (parseFloat(d.paidAmount) || 0));
      if (remaining <= 0) return;
      if (d.type === 'owed_by_me') totalOwedByMe += remaining;
      else totalOwedToMe += remaining;

      if (d.dueDate && d.dueDate <= in7DaysStr && d.dueDate >= '2000-01-01') {
        if (d.dueDate <= todayStr || d.dueDate <= in7DaysStr) dueSoonCount += 1;
      }
    });

    return {
      totalOwedByMe,
      totalOwedToMe,
      netPosition: totalOwedToMe - totalOwedByMe,
      dueSoonCount
    };
  }, [debts]);

  const filteredDebts = useMemo(() => {
    return debts.filter((d) => {
      const remaining = Math.max(0, (parseFloat(d.totalAmount) || 0) - (parseFloat(d.paidAmount) || 0));
      if (filter === 'settled') return remaining <= 0;
      if (filter === 'owed_by_me') return d.type === 'owed_by_me' && remaining > 0;
      if (filter === 'owed_to_me') return d.type === 'owed_to_me' && remaining > 0;
      return true;
    });
  }, [debts, filter]);

  const openAdd = () => {
    setEditingDebt(null);
    setType('owed_by_me');
    setTitle('');
    setPersonName('');
    setTotalAmount('');
    setPaidAmount('0');
    setDueDate('');
    setIsInstallment(false);
    setNotes('');
    setIsModalOpen(true);
  };

  const openEdit = (d) => {
    setEditingDebt(d);
    setType(d.type || 'owed_by_me');
    setTitle(d.title || '');
    setPersonName(d.personName || '');
    setTotalAmount(String(d.totalAmount || ''));
    setPaidAmount(String(d.paidAmount || 0));
    setDueDate(d.dueDate || '');
    setIsInstallment(Boolean(d.isInstallment));
    setNotes(d.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const total = parseNumberInput(totalAmount);
    const paid = Math.max(0, parseNumberInput(paidAmount));
    if (!title.trim() || total <= 0) {
      showToast('أدخل البيان ومبلغاً إجمالياً أكبر من صفر', 'error');
      return;
    }
    const id = editingDebt
      ? editingDebt.id
      : typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dbt-${crypto.randomUUID()}`
        : `dbt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    onSaveDebt({
      id,
      type,
      title: title.trim(),
      personName: personName.trim(),
      totalAmount: total,
      paidAmount: Math.min(total, paid),
      dueDate,
      isInstallment,
      notes: notes.trim(),
      status: paid >= total ? 'settled' : 'active'
    });
    setIsModalOpen(false);
  };

  const openPayModal = (debt) => {
    const remaining = Math.max(0, (parseFloat(debt.totalAmount) || 0) - (parseFloat(debt.paidAmount) || 0));
    setPayingDebt(debt);
    setPaymentAmount(String(remaining));
    setPaymentWalletId(wallets[0]?.id || '');
    setRecordInLedger(true);
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!payingDebt) return;
    const amt = parseNumberInput(paymentAmount);
    if (amt <= 0) {
      showToast('أدخل مبلغ سداد صحيح أكبر من صفر', 'error');
      return;
    }
    onRecordDebtPayment(payingDebt, amt, paymentWalletId, recordInLedger);
    setPayingDebt(null);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              الديون والأقساط والالتزامات
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تابع الفلوس اللي عليك (أقساط/جمعيات/ديون) والمستحقات اللي ليك عند الآخرين
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 text-white text-xs font-bold shadow-md shadow-amber-500/20 transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة قسط أو التزام</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 mb-1">
            <ArrowDownRight className="w-3.5 h-3.5" />
            متبقي عليك (التزامات/أقساط)
          </span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {stats.totalOwedByMe.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mb-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            مستحقات ليك عند الغير
          </span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {stats.totalOwedToMe.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-500 block mb-1">صافي الموقف المالي</span>
          <div className={`text-xl sm:text-2xl font-black ${stats.netPosition >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {stats.netPosition >= 0 ? '+' : ''}
            {stats.netPosition.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            مواعيد قريبة / متأخرة
          </span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {stats.dueSoonCount} <span className="text-xs text-slate-400">بند</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'الكل' },
          { id: 'owed_by_me', label: 'عليا وأقساط' },
          { id: 'owed_to_me', label: 'ليا عند الغير' },
          { id: 'settled', label: 'مسدد بالكامل' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              filter === f.id
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {filteredDebts.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <Scale className="w-10 h-10 text-amber-400 mx-auto mb-2 opacity-80" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">لا توجد التزامات أو ديون في هذا التصنيف</p>
          <p className="text-xs text-slate-400 mt-1">أضف الأقساط الشهرية أو المستحقات لتتبع مواعيدها وأقساطها بدقة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDebts.map((d) => {
            const total = parseFloat(d.totalAmount) || 0;
            const paid = parseFloat(d.paidAmount) || 0;
            const remaining = Math.max(0, total - paid);
            const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            const isSettled = remaining <= 0;
            const todayStr = new Date().toISOString().split('T')[0];
            const isOverdue = !isSettled && d.dueDate && d.dueDate < todayStr;

            return (
              <div
                key={d.id}
                className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          d.type === 'owed_by_me'
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        {d.type === 'owed_by_me' ? 'عليا / التزام' : 'ليا عند الغير'}
                      </span>
                      {d.isInstallment && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          قسط دوري
                        </span>
                      )}
                      {isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                          متأخر
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{d.title}</h3>
                    {d.personName && (
                      <p className="text-xs text-slate-500">الطرف / الجهة: {d.personName}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => openEdit(d)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: 'حذف الالتزام',
                          message: `هل تريد حذف "${d.title}"؟`,
                          confirmText: 'حذف',
                          isDanger: true,
                          onConfirm: () => onDeleteDebt(d.id)
                        })
                      }
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      مدفوع {paid.toLocaleString('ar-EG')} من {total.toLocaleString('ar-EG')} {currency.symbol}
                    </span>
                    <span className="font-black text-slate-900 dark:text-white">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isSettled ? 'bg-emerald-500' : d.type === 'owed_by_me' ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div>
                    {isSettled ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> مسدد بالكامل
                      </span>
                    ) : (
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        المتبقي: {remaining.toLocaleString('ar-EG')} {currency.symbol}
                        {d.dueDate && (
                          <span className="text-[11px] font-normal text-slate-400 mr-2 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {d.dueDate}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {!isSettled && (
                    <button
                      type="button"
                      onClick={() => openPayModal(d)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition shrink-0"
                    >
                      {d.type === 'owed_by_me' ? 'تسجيل سداد' : 'تسجيل تحصيل'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Debt Modal */}
      <ModalWrapper isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="max-w-md" className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {editingDebt ? 'تعديل قسط / التزام' : 'إضافة دين أو قسط جديد'}
          </h3>
          <button type="button" onClick={() => setIsModalOpen(false)} className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setType('owed_by_me')}
              className={`py-2 rounded-lg transition ${type === 'owed_by_me' ? 'bg-white dark:bg-slate-700 text-rose-600 shadow-sm' : 'text-slate-500'}`}
            >
              عليا (قسط / دين)
            </button>
            <button
              type="button"
              onClick={() => setType('owed_to_me')}
              className={`py-2 rounded-lg transition ${type === 'owed_to_me' ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm' : 'text-slate-500'}`}
            >
              ليا (مستحق عند الغير)
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">العنوان / البيان *</label>
            <input
              type="text"
              required
              placeholder="مثال: قسط موبايل، جمعية، سلفة..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم الشخص أو الجهة</label>
            <input
              type="text"
              placeholder="مثال: محمد علي / بنك مصر"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المبلغ الإجمالي *</label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المدفوع مسبقاً</label>
              <input
                type="number"
                step="any"
                min="0"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">تاريخ الاستحقاق</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={isInstallment}
                onChange={(e) => setIsInstallment(e.target.checked)}
                className="rounded text-amber-600"
              />
              <span>أقساط / جمعية</span>
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition"
          >
            حفظ الالتزام
          </button>
        </form>
      </ModalWrapper>

      {/* Quick Payment Modal */}
      <ModalWrapper isOpen={!!payingDebt} onClose={() => setPayingDebt(null)} maxWidth="max-w-sm" className="p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          {payingDebt?.type === 'owed_by_me' ? 'تسجيل دفعة سداد' : 'تسجيل تحصيل مستحقات'}
        </h3>
        <p className="text-xs text-slate-500 mb-4">{payingDebt?.title}</p>
        <form onSubmit={handlePaymentSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              المبلغ ({currency.symbol})
            </label>
            <input
              type="number"
              step="any"
              min="1"
              required
              autoFocus
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white"
            />
          </div>
          {wallets.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">المحفظة المرتبطة</label>
              <select
                value={paymentWalletId}
                onChange={(e) => setPaymentWalletId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="">-- بدون ربط بمحفظة --</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          )}
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={recordInLedger}
              onChange={(e) => setRecordInLedger(e.target.checked)}
              className="rounded text-emerald-600"
            />
            <span>
              {payingDebt?.type === 'owed_by_me'
                ? 'تسجيل المبلغ تلقائياً في المصروفات والسحوبات'
                : 'تسجيل المبلغ تلقائياً في الإيرادات المستلمة'}
            </span>
          </label>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
          >
            تأكيد وتسجيل الدفعة
          </button>
        </form>
      </ModalWrapper>
    </div>
  );
}
