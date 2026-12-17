import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Plus,
  CheckCircle2,
  Clock,
  Phone,
  Edit2,
  Trash2,
  AlertTriangle,
  Layers,
  MessageCircle,
  Sparkles,
  Tag,
  X
} from 'lucide-react';
import { DS } from '../designSystem';
import { GRADE_DEFAULT_FEES } from '../constants';
import { buildWhatsAppPaymentUrl } from '../utils/finance';

export default function ClientsPage({
  students = [],
  clientGroups = [],
  currentMonthIncomes = [],
  selectedMonth = '',
  currentMonthName = '',
  profileConfig,
  currency,
  onOpenAddStudent,
  onEditStudent,
  onDeleteStudent,
  onRecordStudentPayment,
  onUpdateStudentPayment,
  onAddClientGroup,
  onUpdateClientGroup,
  onDeleteClientGroup,
  openConfirm,
  showToast
}) {
  const clientsLabel = profileConfig?.clientsLabel || 'العملاء والطلاب والاشتراكات';
  const clientSingular = profileConfig?.clientSingular || 'مشترك';
  const groupLabel = profileConfig?.groupLabel || 'الفئة / الباقة / المرحلة';

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, paid, unpaid, overdue
  const [groupFilter, setGroupFilter] = useState('all');
  const [isAddingGroup, setIsAddingGroup] = useState(false);
  const [newGroupLabel, setNewGroupLabel] = useState('');
  const [newGroupFee, setNewGroupFee] = useState('');
  const [editingGroupLabel, setEditingGroupLabel] = useState(null);
  const [editGroupFeeDraft, setEditGroupFeeDraft] = useState('');
  const [payingAmountTargetId, setPayingAmountTargetId] = useState(null);
  const [payingAmountDraft, setPayingAmountDraft] = useState('');

  const isMonthEndingSoon = useMemo(() => {
    try {
      const [y, m] = selectedMonth.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const thresholdDay = daysInMonth - 5;
      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      const curDay = now.getDate();
      if (y < curYear || (y === curYear && m < curMonth)) return true;
      if (y === curYear && m === curMonth) return curDay >= thresholdDay;
      return false;
    } catch {
      return false;
    }
  }, [selectedMonth]);

  const clientsWithStatus = useMemo(() => {
    return students.map((std) => {
      const paymentRecord = currentMonthIncomes.find(
        (inc) => inc.studentId === std.id && inc.status === 'received'
      );
      const isPaid = !!paymentRecord;
      const isOverdueWarning = !isPaid && isMonthEndingSoon;
      const groupName = (std.grade || 'عام').trim();
      return {
        ...std,
        isPaid,
        paymentRecord,
        isOverdueWarning,
        groupName
      };
    });
  }, [students, currentMonthIncomes, isMonthEndingSoon]);

  const resolveDefaultFeeForLabel = (lbl) => {
    const clean = (lbl || '').trim();
    if (GRADE_DEFAULT_FEES[clean] !== undefined) return GRADE_DEFAULT_FEES[clean];
    if (clean.includes('أولى')) return 250;
    if (clean.includes('تانية') || clean.includes('ثانية')) return 300;
    return 0;
  };

  const groupBreakdownList = useMemo(() => {
    const map = new Map();
    const savedGroups = Array.isArray(clientGroups) ? clientGroups : [];
    savedGroups.forEach((p) => {
      if (p?.label && !map.has(p.label)) {
        const savedFee = Number(p.defaultFee);
        map.set(p.label, {
          id: p.id || null,
          label: p.label,
          defaultFee: savedFee > 0 ? savedFee : resolveDefaultFeeForLabel(p.label),
          items: [],
          collected: 0,
          remaining: 0,
          paid: 0
        });
      }
    });

    clientsWithStatus.forEach((s) => {
      const key = s.groupName || 'عام';
      if (!map.has(key)) {
        map.set(key, {
          id: null,
          label: key,
          defaultFee: resolveDefaultFeeForLabel(key),
          items: [],
          collected: 0,
          remaining: 0,
          paid: 0
        });
      }
      const entry = map.get(key);
      entry.items.push(s);
      if (s.isPaid) {
        entry.paid += 1;
        entry.collected += parseFloat(s.paymentRecord?.amount ?? s.monthlyFee) || 0;
      } else {
        entry.remaining += parseFloat(s.monthlyFee) || 0;
      }
    });

    return Array.from(map.values());
  }, [clientsWithStatus, clientGroups]);

  const handleSaveGroupFee = (grpLabel) => {
    const feeNum = Math.max(0, parseFloat(editGroupFeeDraft) || 0);
    onUpdateClientGroup?.(grpLabel, { label: grpLabel, defaultFee: feeNum });
    setEditingGroupLabel(null);
    setEditGroupFeeDraft('');
  };

  const handleCreateGroupSubmit = (e) => {
    e.preventDefault();
    const cleanLabel = newGroupLabel.trim();
    if (!cleanLabel) {
      showToast('يرجى كتابة اسم الفئة أولاً', 'error');
      return;
    }
    const feeVal = Math.max(0, parseFloat(newGroupFee) || 0);
    if (groupBreakdownList.some((g) => g.label.toLowerCase() === cleanLabel.toLowerCase())) {
      showToast(`الفئة "${cleanLabel}" موجودة بالفعل`, 'info');
      return;
    }
    onAddClientGroup?.({ label: cleanLabel, defaultFee: feeVal });
    setNewGroupLabel('');
    setNewGroupFee('');
    setIsAddingGroup(false);
  };

  const handleDeleteGroupClick = (grpLabel) => {
    openConfirm({
      title: 'حذف الفئة',
      message: `هل أنت متأكد من حذف فئة "${grpLabel}"؟ إذا كان هناك مسجلين تحتها سيتم نقلهم إلى "عام" دون حذف بياناتهم.`,
      confirmText: 'نعم، حذف الفئة',
      isDanger: true,
      onConfirm: () => {
        if (groupFilter === grpLabel) setGroupFilter('all');
        onDeleteClientGroup?.(grpLabel);
      }
    });
  };

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clientsWithStatus.filter((std) => {
      const matchSearch =
        !q ||
        std.name.toLowerCase().includes(q) ||
        (std.phone && std.phone.includes(q)) ||
        (std.grade && std.grade.toLowerCase().includes(q)) ||
        (std.notes && std.notes.toLowerCase().includes(q));
      if (!matchSearch) return false;
      if (groupFilter !== 'all' && std.groupName !== groupFilter) return false;
      if (filter === 'paid') return std.isPaid;
      if (filter === 'unpaid') return !std.isPaid;
      if (filter === 'overdue') return std.isOverdueWarning;
      return true;
    });
  }, [clientsWithStatus, search, filter, groupFilter]);

  const paidCount = clientsWithStatus.filter((s) => s.isPaid).length;
  const unpaidCount = clientsWithStatus.length - paidCount;
  const overdueCount = clientsWithStatus.filter((s) => s.isOverdueWarning).length;

  const collectedTotal = clientsWithStatus
    .filter((s) => s.isPaid)
    .reduce((sum, s) => sum + (parseFloat(s.paymentRecord?.amount ?? s.monthlyFee) || 0), 0);
  const remainingTotal = clientsWithStatus
    .filter((s) => !s.isPaid)
    .reduce((sum, s) => sum + (parseFloat(s.monthlyFee) || 0), 0);
  const totalExpected = collectedTotal + remainingTotal;
  const collectionRate = totalExpected > 0 ? Math.round((collectedTotal / totalExpected) * 100) : 0;

  const handleDeleteClick = (client) => {
    openConfirm({
      title: `حذف ${clientSingular}`,
      message: `هل أنت متأكد من حذف "${client.name}"؟`,
      confirmText: 'نعم، حذف',
      isDanger: true,
      onConfirm: () => {
        onDeleteStudent(client.id);
        showToast(`تم حذف ${client.name} بنجاح`, 'info');
      }
    });
  };

  const handleRecordClick = (client, customAmount = null) => {
    const amt = customAmount !== null ? Number(customAmount) : Number(client.monthlyFee) || 0;
    const didRecord = onRecordStudentPayment(client, amt);
    if (didRecord !== false) {
      showToast(`تم تسجيل سداد "${client.name}" بمبلغ ${amt.toLocaleString('ar-EG')} ${currency.symbol}`, 'success');
      setPayingAmountTargetId(null);
      setPayingAmountDraft('');
    }
  };

  const handleSavePaymentEdit = (client) => {
    const parsed = parseFloat(payingAmountDraft);
    if (!(parsed > 0)) {
      showToast('يرجى إدخال مبلغ صحيح أكبر من صفر', 'error');
      return;
    }
    if (client.isPaid) {
      const ok = onUpdateStudentPayment?.(client, parsed);
      if (ok !== false) {
        setPayingAmountTargetId(null);
        setPayingAmountDraft('');
      }
    } else {
      handleRecordClick(client, parsed);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Page Header */}
      <div className={`${DS.surfaces.card} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-fuchsia-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/20 shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className={DS.typography.h1}>{clientsLabel}</h2>
              <span className={DS.badges.info}>
                {students.length} {clientSingular} • شهر {currentMonthName}
              </span>
            </div>
            <p className={`${DS.typography.caption} mt-0.5`}>
              صفحة مستقلة لمتابعة الاشتراكات، نسبة التحصيل، إشعارات التأخير، وتذكير السداد عبر واتساب
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddStudent(groupFilter !== 'all' ? groupFilter : '')}
          className={`${DS.buttons.accent} px-4 py-2.5 text-xs sm:text-sm shrink-0`}
        >
          <Plus className="w-4 h-4" />
          <span>إضافة {clientSingular} جديد</span>
        </button>
      </div>

      {/* 4 Staggered KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className={`${DS.surfaces.cardInteractive} p-4 sm:p-5 stagger-1`}>
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 block mb-1">
            نسبة التحصيل الشهرية
          </span>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
            {collectionRate}%
          </div>
          <div className="mt-2.5 w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
              style={{ width: `${collectionRate}%` }}
            />
          </div>
        </div>

        <div className={`${DS.surfaces.cardInteractive} p-4 sm:p-5 stagger-2`}>
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            المحصل ({paidCount})
          </span>
          <div className={`${DS.typography.kpiCompact} text-slate-900 dark:text-white`}>
            {collectedTotal.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className={`${DS.surfaces.cardInteractive} p-4 sm:p-5 stagger-3`}>
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 mb-1">
            <Clock className="w-3.5 h-3.5" />
            المتبقي ({unpaidCount})
          </span>
          <div className={`${DS.typography.kpiCompact} text-slate-900 dark:text-white`}>
            {remainingTotal.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className={`${DS.surfaces.cardInteractive} p-4 sm:p-5 stagger-4`}>
          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 mb-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            متأخرون عن السداد
          </span>
          <div className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
            {overdueCount} <span className="text-xs font-bold text-slate-400">{clientSingular}</span>
          </div>
        </div>
      </div>

      {/* Group / Plan Breakdown Filter Cards + Add/Delete Categories */}
      <div className={`${DS.surfaces.card} p-4 sm:p-5 space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span>إدارة {groupLabel} ({groupBreakdownList.length}):</span>
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {groupFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setGroupFilter('all')}
                className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline px-2 py-1"
              >
                عرض جميع الفئات
              </button>
            )}
            {onAddClientGroup && (
              <button
                type="button"
                onClick={() => setIsAddingGroup((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                  isAddingGroup
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    : 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 hover:bg-purple-100'
                }`}
              >
                {isAddingGroup ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isAddingGroup ? 'إلغاء' : 'إضافة فئة جديدة'}</span>
              </button>
            )}
          </div>
        </div>

        {isAddingGroup && (
          <form
            onSubmit={handleCreateGroupSubmit}
            className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/60 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
          >
            <div className="sm:col-span-6">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                اسم الفئة / المرحلة / الباقة
              </label>
              <input
                type="text"
                required
                placeholder="مثال: أولى ثانوي، باقة VIP، تصميم مواقع..."
                value={newGroupLabel}
                onChange={(e) => setNewGroupLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                القيمة الافتراضية ({currency.symbol})
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="اختياري (مثال: 300)"
                value={newGroupFee}
                onChange={(e) => setNewGroupFee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-sm transition active:scale-95 flex items-center justify-center gap-1"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>حفظ الفئة</span>
              </button>
            </div>
          </form>
        )}

        {groupBreakdownList.length === 0 ? (
          <div className="py-4 text-center text-xs text-slate-400">
            لا توجد فئات مضافة بعد — اضغط <strong>+ إضافة فئة جديدة</strong> لتنظيم الطلاب أو المشتركين أو الباقات حسب عملك.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupBreakdownList.map((grp) => {
              const isSelected = groupFilter === grp.label;
              const pct = grp.items.length > 0 ? Math.round((grp.paid / grp.items.length) * 100) : 0;
              return (
                <div
                  key={grp.label}
                  role="button"
                  tabIndex={0}
                  onClick={() => setGroupFilter(isSelected ? 'all' : grp.label)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setGroupFilter(isSelected ? 'all' : grp.label);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer group relative ${
                    isSelected
                      ? 'border-purple-500 bg-purple-50/70 dark:bg-purple-950/40 ring-2 ring-purple-500/20'
                      : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-purple-700 dark:text-purple-300 truncate">{grp.label}</span>
                      {grp.defaultFee > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-purple-100/80 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-bold shrink-0">
                          {grp.defaultFee} {currency.symbol}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[11px] text-slate-500">
                        {grp.paid}/{grp.items.length} سددوا
                      </span>
                      {onUpdateClientGroup && grp.label !== 'عام' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (editingGroupLabel === grp.label) {
                              setEditingGroupLabel(null);
                            } else {
                              setEditingGroupLabel(grp.label);
                              setEditGroupFeeDraft(String(grp.defaultFee || ''));
                            }
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition"
                          title={`تعديل السعر الافتراضي لفئة ${grp.label}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {onDeleteClientGroup && grp.label !== 'عام' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGroupClick(grp.label);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                          title={`حذف فئة ${grp.label}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {editingGroupLabel === grp.label && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="mb-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/60 flex items-center gap-1.5"
                    >
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="السعر الافتراضي"
                        value={editGroupFeeDraft}
                        onChange={(e) => setEditGroupFeeDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSaveGroupFee(grp.label);
                          } else if (e.key === 'Escape') {
                            setEditingGroupLabel(null);
                          }
                        }}
                        className="w-24 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveGroupFee(grp.label)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition"
                      >
                        حفظ
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingGroupLabel(null)}
                        className="px-2 py-1 rounded-lg text-[11px] text-slate-500 hover:text-slate-700"
                      >
                        إلغاء
                      </button>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold sensitive-amount">
                      محصل: {grp.collected.toLocaleString('ar-EG')} {currency.symbol}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 font-bold sensitive-amount">
                      متبقي: {grp.remaining.toLocaleString('ar-EG')} {currency.symbol}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white dark:bg-slate-900 overflow-hidden mb-2.5">
                    <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <span className="text-[10px] font-bold text-slate-400">
                      {isSelected ? '✓ محددة الآن' : 'اضغط للتحديد'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setGroupFilter(grp.label);
                        onOpenAddStudent(grp.label);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition active:scale-95 ${
                        isSelected
                          ? 'bg-purple-600 text-white hover:bg-purple-500 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/60'
                      }`}
                    >
                      <Plus className="w-3 h-3" />
                      <span>إضافة هنا</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Search & Status Filters + Directory Cards */}
      <div className={`${DS.surfaces.card} overflow-hidden`}>
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={`ابحث باسم ${clientSingular}، رقم الهاتف، أو الملاحظات...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-4 sm:flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold gap-1">
            {[
              { id: 'all', label: `الكل (${students.length})` },
              { id: 'paid', label: `سددوا (${paidCount})` },
              { id: 'unpaid', label: `متبقي (${unpaidCount})` },
              { id: 'overdue', label: `متأخر (${overdueCount})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`py-1.5 px-3 rounded-lg transition text-center whitespace-nowrap ${
                  filter === t.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clients Grid */}
        {filteredClients.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <Sparkles className="w-10 h-10 text-purple-400 mx-auto mb-3 opacity-70" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {students.length === 0 ? `لا يوجد أي ${clientsLabel} مسجلين بعد` : 'لا توجد نتائج مطابقة للبحث أو الفلتر'}
            </h3>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              {students.length === 0
                ? `أضف بيانات ${clientsLabel} لتسجيل مدفوعاتهم الشهرية بضغطة زر وتصدير تذكيرات الدفع.`
                : 'جرّب مسح نص البحث أو اختيار تبويب آخر.'}
            </p>
            {(students.length === 0 || groupFilter !== 'all') && (
              <button
                type="button"
                onClick={() => onOpenAddStudent(groupFilter !== 'all' ? groupFilter : '')}
                className={`${DS.buttons.accent} px-5 py-2.5 text-xs`}
              >
                <Plus className="w-4 h-4" />
                <span>
                  {groupFilter !== 'all'
                    ? `إضافة أول ${clientSingular} في "${groupFilter}"`
                    : `إضافة أول ${clientSingular}`}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredClients.map((std) => {
              const waUrl =
                !std.isPaid && std.phone
                  ? buildWhatsAppPaymentUrl(std.phone, std.name, std.monthlyFee, currency.symbol, currentMonthName)
                  : '';

              return (
                <div
                  key={std.id}
                  className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between gap-3 ${
                    std.isPaid
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-900/60'
                      : std.isOverdueWarning
                        ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-300 dark:border-rose-900/60'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-purple-400/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                          std.isPaid
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : std.isOverdueWarning
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
                              : 'bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300'
                        }`}
                      >
                        {std.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{std.name}</h4>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                            {std.grade}
                          </span>
                          {std.isOverdueWarning && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold">
                              متأخر
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditStudent(std)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-white dark:hover:bg-slate-800 transition"
                        title="تعديل"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClick(std)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-800 transition"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(std.phone || std.notes) && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                      {std.phone && (
                        <div className="flex items-center gap-1" dir="ltr">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{std.phone}</span>
                        </div>
                      )}
                      {std.notes && <div className="truncate">{std.notes}</div>}
                    </div>
                  )}

                  {(() => {
                    const paidAmount = std.isPaid
                      ? parseFloat(std.paymentRecord?.amount ?? std.monthlyFee) || 0
                      : parseFloat(std.monthlyFee) || 0;
                    const baseFee = parseFloat(std.monthlyFee) || 0;
                    const isEditingThisAmount = payingAmountTargetId === std.id;

                    return (
                      <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-black text-base text-slate-900 dark:text-white sensitive-amount tabular-nums">
                              {paidAmount.toLocaleString('ar-EG')} <span className="text-xs font-bold text-slate-400">{currency.symbol}</span>
                            </div>
                            {std.isPaid && paidAmount !== baseFee && (
                              <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                المقرر: {baseFee.toLocaleString('ar-EG')} {currency.symbol}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition"
                                title="إرسال تذكير دفع عبر واتساب"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}

                            {std.isPaid ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingThisAmount) {
                                    setPayingAmountTargetId(null);
                                  } else {
                                    setPayingAmountTargetId(std.id);
                                    setPayingAmountDraft(String(paidAmount));
                                  }
                                }}
                                className={`${DS.badges.success} hover:ring-2 hover:ring-emerald-500/30 transition cursor-pointer`}
                                title="اضغط لتعديل المبلغ المدفوع لهذا الشهر"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>سدد</span>
                                <Edit2 className="w-2.5 h-2.5 mr-0.5 opacity-80" />
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingThisAmount) {
                                      setPayingAmountTargetId(null);
                                    } else {
                                      setPayingAmountTargetId(std.id);
                                      setPayingAmountDraft(String(baseFee));
                                    }
                                  }}
                                  className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-purple-600 transition"
                                  title="تسجيل سداد بمبلغ مختلف عن المقرر"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRecordClick(std)}
                                  className={`${DS.buttons.accent} px-3 py-1.5 text-[11px]`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>تسجيل سداد</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {isEditingThisAmount && (
                          <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-purple-200 dark:border-purple-800/60 flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              step="any"
                              placeholder="المبلغ المدفوع"
                              value={payingAmountDraft}
                              onChange={(e) => setPayingAmountDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSavePaymentEdit(std);
                                } else if (e.key === 'Escape') {
                                  setPayingAmountTargetId(null);
                                }
                              }}
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSavePaymentEdit(std)}
                              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold transition shrink-0"
                            >
                              {std.isPaid ? 'تحديث المبلغ' : 'تأكيد السداد'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPayingAmountTargetId(null)}
                              className="px-2 py-1.5 text-[11px] text-slate-400 hover:text-slate-600 shrink-0"
                            >
                              إلغاء
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
