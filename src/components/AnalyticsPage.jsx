import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Printer,
  PieChart,
  Calendar,
  Award,
  Wallet
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { ARABIC_MONTHS, CATEGORIES, normalizeDateString } from '../constants';

export default function AnalyticsPage({
  incomes = [],
  withdrawals = [],
  wallets = [],
  selectedMonth = '',
  currency,
  userName = 'المستخدم'
}) {
  const initialYear = parseInt((selectedMonth || '').split('-')[0], 10) || new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(initialYear);

  const availableYears = useMemo(() => {
    const years = new Set([new Date().getFullYear(), initialYear]);
    incomes.forEach((i) => {
      const y = parseInt(normalizeDateString(i?.date).slice(0, 4), 10);
      if (!isNaN(y) && y > 2000) years.add(y);
    });
    withdrawals.forEach((w) => {
      const y = parseInt(normalizeDateString(w?.date).slice(0, 4), 10);
      if (!isNaN(y) && y > 2000) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [incomes, withdrawals, initialYear]);

  // 12-month data for selectedYear
  const annualMonthlyData = useMemo(() => {
    return ARABIC_MONTHS.map((name, idx) => {
      const prefix = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      const incReceived = incomes
        .filter((i) => i.status === 'received' && normalizeDateString(i.date).startsWith(prefix))
        .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
      const incPending = incomes
        .filter((i) => i.status === 'pending' && normalizeDateString(i.date).startsWith(prefix))
        .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
      const exp = withdrawals
        .filter((w) => normalizeDateString(w.date).startsWith(prefix))
        .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);
      return {
        month: name,
        income: incReceived,
        pending: incPending,
        expenses: exp,
        net: incReceived - exp
      };
    });
  }, [incomes, withdrawals, selectedYear]);

  const annualTotals = useMemo(() => {
    const received = annualMonthlyData.reduce((s, m) => s + m.income, 0);
    const pending = annualMonthlyData.reduce((s, m) => s + m.pending, 0);
    const expenses = annualMonthlyData.reduce((s, m) => s + m.expenses, 0);
    const net = received - expenses;
    const savingsRate = received > 0 ? Math.round((net / received) * 100) : 0;
    const bestMonth = [...annualMonthlyData].sort((a, b) => b.income - a.income)[0];
    return { received, pending, expenses, net, savingsRate, bestMonth };
  }, [annualMonthlyData]);

  // Month-over-Month Comparison (selectedMonth vs previous month)
  const momComparison = useMemo(() => {
    const [yStr, mStr] = (selectedMonth || '').split('-');
    const y = parseInt(yStr, 10);
    const m = parseInt(mStr, 10);
    if (!y || !m) return null;

    const prevM = m === 1 ? 12 : m - 1;
    const prevY = m === 1 ? y - 1 : y;
    const prevKey = `${prevY}-${String(prevM).padStart(2, '0')}`;

    const curInc = incomes
      .filter((i) => i.status === 'received' && normalizeDateString(i.date).startsWith(selectedMonth))
      .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
    const prevInc = incomes
      .filter((i) => i.status === 'received' && normalizeDateString(i.date).startsWith(prevKey))
      .reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);

    const curExp = withdrawals
      .filter((w) => normalizeDateString(w.date).startsWith(selectedMonth))
      .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);
    const prevExp = withdrawals
      .filter((w) => normalizeDateString(w.date).startsWith(prevKey))
      .reduce((s, w) => s + (parseFloat(w.amount) || 0), 0);

    const incDiffPct = prevInc > 0 ? Math.round(((curInc - prevInc) / prevInc) * 100) : curInc > 0 ? 100 : 0;
    const expDiffPct = prevExp > 0 ? Math.round(((curExp - prevExp) / prevExp) * 100) : curExp > 0 ? 100 : 0;

    return {
      curLabel: `${ARABIC_MONTHS[m - 1]} ${y}`,
      prevLabel: `${ARABIC_MONTHS[prevM - 1]} ${prevY}`,
      curInc,
      prevInc,
      curExp,
      prevExp,
      incDiffPct,
      expDiffPct
    };
  }, [incomes, withdrawals, selectedMonth]);

  // Top Expense Categories for selectedYear
  const topExpenseReasons = useMemo(() => {
    const prefix = `${selectedYear}-`;
    const map = {};
    withdrawals
      .filter((w) => normalizeDateString(w.date).startsWith(prefix))
      .forEach((w) => {
        const r = (w.reason || 'أخرى').trim();
        map[r] = (map[r] || 0) + (parseFloat(w.amount) || 0);
      });
    return Object.entries(map)
      .map(([reason, total]) => ({ reason, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [withdrawals, selectedYear]);

  // Top Income Categories for selectedYear
  const topIncomeCategories = useMemo(() => {
    const prefix = `${selectedYear}-`;
    const map = {};
    incomes
      .filter((i) => i.status === 'received' && normalizeDateString(i.date).startsWith(prefix))
      .forEach((i) => {
        const cat = i.category || 'other';
        map[cat] = (map[cat] || 0) + (parseFloat(i.amount) || 0);
      });
    return Object.entries(map)
      .map(([catId, total]) => ({
        id: catId,
        name: CATEGORIES.find((c) => c.id === catId)?.name || catId,
        color: CATEGORIES.find((c) => c.id === catId)?.color || '#10b981',
        total
      }))
      .sort((a, b) => b.total - a.total);
  }, [incomes, selectedYear]);

  // Clean Print / PDF Report Generator
  const handlePrintPdfReport = () => {
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;

    const rowsHtml = annualMonthlyData
      .map(
        (m) => `
        <tr>
          <td>${m.month}</td>
          <td>${m.income.toLocaleString('ar-EG')} ${currency.symbol}</td>
          <td>${m.expenses.toLocaleString('ar-EG')} ${currency.symbol}</td>
          <td style="font-weight:bold;color:${m.net >= 0 ? '#059669' : '#dc2626'}">${m.net.toLocaleString('ar-EG')} ${currency.symbol}</td>
        </tr>`
      )
      .join('');

    win.document.write(`<!doctype html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>التقرير المالي السنوي - ${selectedYear} - رصيدي</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 28px; color: #0f172a; }
          h1 { margin: 0 0 6px; font-size: 22px; color: #059669; }
          .meta { font-size: 12px; color: #64748b; margin-bottom: 20px; }
          .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
          .kpi { border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px; background: #f8fafc; }
          .kpi .lbl { font-size: 11px; color: #475569; }
          .kpi .val { font-size: 18px; font-weight: bold; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: right; }
          th { background: #ecfdf5; color: #065f46; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <h1>التقرير المالي السنوي (${selectedYear}) — تطبيق رصيدي</h1>
        <div class="meta">الحساب: ${userName} • تاريخ الإصدار: ${new Date().toLocaleDateString('ar-EG')} • عدد المحافظ: ${wallets.length}</div>
        <div class="kpis">
          <div class="kpi"><div class="lbl">الدخل السنوي المحصل</div><div class="val">${annualTotals.received.toLocaleString('ar-EG')} ${currency.symbol}</div></div>
          <div class="kpi"><div class="lbl">المصروفات السنوية</div><div class="val">${annualTotals.expenses.toLocaleString('ar-EG')} ${currency.symbol}</div></div>
          <div class="kpi"><div class="lbl">صافي الفائض</div><div class="val">${annualTotals.net.toLocaleString('ar-EG')} ${currency.symbol}</div></div>
          <div class="kpi"><div class="lbl">نسبة الادخار</div><div class="val">${annualTotals.savingsRate}%</div></div>
        </div>
        <table>
          <thead><tr><th>الشهر</th><th>الدخل المحصل</th><th>المصروفات</th><th>الصافي</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>`);
    win.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              التقارير السنوية والتحليلات المالية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مقارنات الأداء بين الشهور، ملخص السنة الكاملة، وتصدير تقرير PDF للطباعة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>سنة {y}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={handlePrintPdfReport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow transition active:scale-95"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة / تصدير PDF</span>
          </button>
        </div>
      </div>

      {/* Annual KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-emerald-600 block mb-1">إجمالي دخل {selectedYear}</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {annualTotals.received.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
          {annualTotals.pending > 0 && (
            <span className="text-[11px] text-amber-500">+ {annualTotals.pending.toLocaleString('ar-EG')} معلق</span>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-rose-600 block mb-1">إجمالي مصروفات {selectedYear}</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {annualTotals.expenses.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-blue-600 block mb-1">صافي الفائض السنوي</span>
          <div className={`text-xl sm:text-2xl font-black ${annualTotals.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {annualTotals.net.toLocaleString('ar-EG')} <span className="text-xs text-slate-400">{currency.symbol}</span>
          </div>
          <span className="text-[11px] text-slate-400">معدل ادخار {annualTotals.savingsRate}%</span>
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-purple-600 flex items-center gap-1 mb-1">
            <Award className="w-3.5 h-3.5" />
            أفضل شهر دخلاً في {selectedYear}
          </span>
          <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            {annualTotals.bestMonth?.income > 0 ? annualTotals.bestMonth.month : '—'}
          </div>
          {annualTotals.bestMonth?.income > 0 && (
            <span className="text-[11px] text-slate-400">
              {annualTotals.bestMonth.income.toLocaleString('ar-EG')} {currency.symbol}
            </span>
          )}
        </div>
      </div>

      {/* Month-over-Month Comparison */}
      {momComparison && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-500" />
            <span>مقارنة {momComparison.curLabel} مقارنة بـ {momComparison.prevLabel}</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block">الدخل المحصل</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {momComparison.curInc.toLocaleString('ar-EG')} {currency.symbol}
                </span>
                <span className="text-[11px] text-slate-400 block">
                  الشهر السابق: {momComparison.prevInc.toLocaleString('ar-EG')} {currency.symbol}
                </span>
              </div>
              <span
                className={`text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 ${
                  momComparison.incDiffPct >= 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {momComparison.incDiffPct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {momComparison.incDiffPct >= 0 ? '+' : ''}{momComparison.incDiffPct}%
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block">المصروفات والمسحوبات</span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {momComparison.curExp.toLocaleString('ar-EG')} {currency.symbol}
                </span>
                <span className="text-[11px] text-slate-400 block">
                  الشهر السابق: {momComparison.prevExp.toLocaleString('ar-EG')} {currency.symbol}
                </span>
              </div>
              <span
                className={`text-xs font-black px-2.5 py-1 rounded-full flex items-center gap-1 ${
                  momComparison.expDiffPct <= 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {momComparison.expDiffPct >= 0 ? '+' : ''}{momComparison.expDiffPct}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 12-Month BarChart */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-4">
          الأداء الشهري خلال سنة {selectedYear} (الدخل مقابل المصروفات)
        </h3>
        <div className="h-72 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={annualMonthlyData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="income" name="الدخل المحصل" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expenses" name="المصروفات" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Breakdowns: Income Sources & Top Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-500" />
            <span>مصادر الدخل خلال {selectedYear}</span>
          </h3>
          {topIncomeCategories.length === 0 ? (
            <p className="text-xs text-slate-400">لا توجد إيرادات مسجلة في هذه السنة.</p>
          ) : (
            <div className="space-y-2.5">
              {topIncomeCategories.map((c) => {
                const pct = annualTotals.received > 0 ? Math.round((c.total / annualTotals.received) * 100) : 0;
                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">{c.name}</span>
                      <span className="font-black text-slate-900 dark:text-white">
                        {c.total.toLocaleString('ar-EG')} {currency.symbol} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.color }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-rose-500" />
            <span>أعلى بنود المصروفات في {selectedYear}</span>
          </h3>
          {topExpenseReasons.length === 0 ? (
            <p className="text-xs text-slate-400">لا توجد مصروفات مسجلة في هذه السنة.</p>
          ) : (
            <div className="space-y-2.5">
              {topExpenseReasons.map((r) => {
                const pct = annualTotals.expenses > 0 ? Math.round((r.total / annualTotals.expenses) * 100) : 0;
                return (
                  <div key={r.reason} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">{r.reason}</span>
                      <span className="font-black text-rose-600 dark:text-rose-400">
                        {r.total.toLocaleString('ar-EG')} {currency.symbol} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-rose-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
