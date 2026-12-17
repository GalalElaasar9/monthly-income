import React, { useState, useEffect, useRef, useMemo } from 'react';
import { X, Save, GraduationCap, DollarSign, Phone, FileText, Check, Layers } from 'lucide-react';
import ModalWrapper from './ModalWrapper';
import { parseNumberInput, GRADE_DEFAULT_FEES } from '../constants';

const resolveDefaultFee = (label) => {
  const clean = (label || '').trim();
  if (GRADE_DEFAULT_FEES[clean] !== undefined) return GRADE_DEFAULT_FEES[clean];
  if (clean.includes('أولى')) return 250;
  if (clean.includes('تانية') || clean.includes('ثانية')) return 300;
  return 0;
};

export default function StudentModal({
  isOpen,
  onClose,
  onSaveStudent,
  editingStudent,
  initialGroup = '',
  students = [],
  clientGroups = [],
  profileConfig,
  currency,
  showToast
}) {
  const clientSingular = profileConfig?.clientSingular || 'مشترك / طالب';
  const groupLabel = profileConfig?.groupLabel || 'الفئة / الباقة / المرحلة';

  // Merge user-defined clientGroups + any distinct categories already used by saved records
  // Default fee uses saved group override first, otherwise falls back to GRADE_DEFAULT_FEES (أولى ثانوي: 250, تانية ثانوي: 300)
  const presets = useMemo(() => {
    const map = new Map();
    (Array.isArray(clientGroups) ? clientGroups : []).forEach((g) => {
      const label = (g?.label || '').trim();
      if (label && !map.has(label.toLowerCase())) {
        const explicitFee = Number(g.defaultFee);
        map.set(label.toLowerCase(), {
          label,
          defaultFee: explicitFee > 0 ? explicitFee : resolveDefaultFee(label)
        });
      }
    });
    (Array.isArray(students) ? students : []).forEach((s) => {
      const label = (s?.grade || '').trim();
      if (label && label !== 'عام' && !map.has(label.toLowerCase())) {
        map.set(label.toLowerCase(), {
          label,
          defaultFee: resolveDefaultFee(label)
        });
      }
    });
    return Array.from(map.values());
  }, [clientGroups, students]);

  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    submittingRef.current = false;
    if (editingStudent) {
      setName(editingStudent.name || '');
      const editGroup = editingStudent.grade || presets[0]?.label || 'عام';
      setGrade(editGroup);
      const matched = presets.find((p) => p.label === editGroup);
      setMonthlyFee(
        editingStudent.monthlyFee
          ? String(editingStudent.monthlyFee)
          : matched?.defaultFee > 0
            ? String(matched.defaultFee)
            : ''
      );
      setPhone(editingStudent.phone || '');
      setNotes(editingStudent.notes || '');
    } else {
      setName('');
      const targetGroup = (initialGroup || '').trim() || presets[0]?.label || '';
      setGrade(targetGroup);
      const matched = presets.find((p) => p.label === targetGroup);
      setMonthlyFee(matched?.defaultFee > 0 ? String(matched.defaultFee) : '');
      setPhone('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingStudent, isOpen, initialGroup]);

  const handleGradeSelect = (newGrade) => {
    setGrade(newGrade);
    const foundPreset = presets.find((p) => p.label === newGrade);
    const prevPreset = presets.find((p) => p.label === grade);
    const newDefault = foundPreset?.defaultFee > 0 ? String(foundPreset.defaultFee) : '';
    const prevDefault = prevPreset?.defaultFee > 0 ? String(prevPreset.defaultFee) : '';
    if (!editingStudent && (!monthlyFee || monthlyFee === prevDefault)) {
      if (newDefault) setMonthlyFee(newDefault);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!name.trim()) {
      showToast(`يرجى إدخال اسم الـ${clientSingular}`, 'error');
      return;
    }
    const fee = parseNumberInput(monthlyFee);
    if (fee <= 0) {
      showToast('يرجى إدخال مبلغ اشتراك صحيح أكبر من صفر', 'error');
      return;
    }

    submittingRef.current = true;
    const uniqueId =
      editingStudent
        ? editingStudent.id
        : (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? `std-${crypto.randomUUID()}`
            : `std-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);

    onSaveStudent({
      id: uniqueId,
      name: name.trim(),
      grade: grade.trim() || 'عام',
      monthlyFee: fee,
      phone: phone.trim(),
      notes: notes.trim(),
    });

    showToast(editingStudent ? `تم تعديل بيانات الـ${clientSingular} بنجاح` : `تمت إضافة الـ${clientSingular} بنجاح`, 'success');
    onClose();
  };

  return (
    <ModalWrapper isOpen={isOpen} onClose={onClose} maxWidth="max-w-md" className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {editingStudent ? `تعديل بيانات ${clientSingular}` : `إضافة ${clientSingular} جديد`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تسجيل البيانات لتسهيل متابعة المدفوعات والاشتراكات
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            اسم {clientSingular} <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="مثال: أحمد محمود"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 transition"
            autoFocus
          />
        </div>

        {/* Group / Plan / Grade Selector + Custom Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>{groupLabel} <span className="text-rose-500">*</span></span>
            </label>
            {presets.length > 0 && (
              <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                اختر من الفئات ({presets.length})
              </span>
            )}
          </div>

          {presets.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2.5">
              {presets.map((p) => {
                const isActive = grade.trim().toLowerCase() === p.label.trim().toLowerCase();
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => handleGradeSelect(p.label)}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 active:scale-95 ${
                      isActive
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/25 ring-2 ring-purple-500/30'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-purple-400'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{p.label}</span>
                    {p.defaultFee > 0 && (
                      <span className={`text-[10px] ${isActive ? 'text-purple-100' : 'opacity-75'}`}>
                        ({p.defaultFee} {currency.symbol})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <input
            type="text"
            required
            placeholder={
              presets.length > 0
                ? 'أو اكتب اسم فئة جديدة مخصصة...'
                : `اكتب ${groupLabel} (مثل: أولى ثانوي، باقة VIP، عميل شهري)...`
            }
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 transition"
          />
        </div>

        {/* Monthly Fee */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              قيمة الاشتراك / الدفعة ({currency.symbol}) <span className="text-rose-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400">
              قابل للتعديل لأي مبلغ
            </span>
          </div>
          <div className="relative">
            <DollarSign className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              inputMode="numeric"
              required
              placeholder="300"
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(e.target.value)}
              className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
          </div>
        </div>

        {/* Phone */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            رقم الهاتف أو الواتساب
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="010xxxxxxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            ملاحظات أو مواعيد المتابعة
          </label>
          <div className="relative">
            <FileText className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="مثال: موعد التجديد يوم 5 من كل شهر"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 transition"
            />
          </div>
        </div>

        {/* Actions CTA */}
        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 hover:shadow-lg transition flex items-center gap-1.5 active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{editingStudent ? 'حفظ التعديلات' : `إضافة ${clientSingular}`}</span>
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
}
