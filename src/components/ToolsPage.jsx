import React, { useState, useMemo } from 'react';
import {
  Calculator,
  PieChart,
  Sparkles,
  Coins,
  Scale,
  ArrowLeftRight,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { CURRENCIES, parseNumberInput } from '../constants';

export default function ToolsPage({
  receivedTotal = 0,
  totalWalletsBalance = 0,
  currency,
  onApplySplitBudget,
  onRecordZakatExpense,
  onCreateInstallmentDebt,
  showToast
}) {
  const [activeTool, setActiveTool] = useState('split'); // split | zakat | loan | fx

  // 1. 50/30/20 Income Split State
  const [splitIncome, setSplitIncome] = useState(() => (receivedTotal > 0 ? String(receivedTotal) : '15000'));
  const [needsPct, setNeedsPct] = useState(50);
  const [wantsPct, setWantsPct] = useState(30);
  const savingsPct = Math.max(0, 100 - needsPct - wantsPct);

  const splitAmounts = useMemo(() => {
    const inc = parseNumberInput(splitIncome);
    return {
      total: inc,
      needs: Math.round((inc * needsPct) / 100),
      wants: Math.round((inc * wantsPct) / 100),
      savings: Math.round((inc * savingsPct) / 100)
    };
  }, [splitIncome, needsPct, wantsPct, savingsPct]);

  // 2. Zakat Calculator State
  const [zCash, setZCash] = useState(() => (totalWalletsBalance > 0 ? String(Math.round(totalWalletsBalance)) : '0'));
  const [zGoldGrams, setZGoldGrams] = useState('0');
  const [zGoldPrice, setZGoldPrice] = useState('3750');
  const [zReceivables, setZReceivables] = useState('0');
  const [zDebts, setZDebts] = useState('0');

  const zakatCalc = useMemo(() => {
    const cash = parseNumberInput(zCash);
    const goldVal = parseNumberInput(zGoldGrams) * parseNumberInput(zGoldPrice);
    const rec = parseNumberInput(zReceivables);
    const deb = parseNumberInput(zDebts);
    const netWealth = Math.max(0, cash + goldVal + rec - deb);
    const nisab = 85 * parseNumberInput(zGoldPrice);
    const isDue = nisab > 0 && netWealth >= nisab;
    const zakatAmount = isDue ? Math.round(netWealth * 0.025) : 0;
    return { netWealth, nisab, isDue, zakatAmount };
  }, [zCash, zGoldGrams, zGoldPrice, zReceivables, zDebts]);

  // 3. Loan / Installment Calculator State
  const [loanPrice, setLoanPrice] = useState('30000');
  const [loanDown, setLoanDown] = useState('5000');
  const [loanRate, setLoanRate] = useState('18');
  const [loanMonths, setLoanMonths] = useState('12');

  const loanCalc = useMemo(() => {
    const principal = Math.max(0, parseNumberInput(loanPrice) - parseNumberInput(loanDown));
    const annualRate = Math.max(0, parseNumberInput(loanRate));
    const months = Math.max(1, parseInt(loanMonths, 10) || 1);
    const totalInterest = Math.round(principal * (annualRate / 100) * (months / 12));
    const totalPayable = principal + totalInterest;
    const monthlyPayment = Math.round(totalPayable / months);
    return { principal, totalInterest, totalPayable, monthlyPayment, months };
  }, [loanPrice, loanDown, loanRate, loanMonths]);

  // 4. Currency Converter State
  const [fxAmount, setFxAmount] = useState('100');
  const [fxFrom, setFxFrom] = useState('USD');
  const [fxTo, setFxTo] = useState('EGP');
  const [fxRates, setFxRates] = useState({
    EGP: 1,
    USD: 50.5,
    SAR: 13.45,
    AED: 13.75,
    EUR: 53.2,
    KWD: 164.0
  });

  const fxResult = useMemo(() => {
    const amt = parseNumberInput(fxAmount);
    const inEgp = amt * (fxRates[fxFrom] || 1);
    const targetRate = fxRates[fxTo] || 1;
    return targetRate > 0 ? inEgp / targetRate : 0;
  }, [fxAmount, fxFrom, fxTo, fxRates]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              مركز الخدمات والحاسبات المالية الذكية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أدوات عملية متكاملة لتوزيع الراتب، حساب الزكاة، تخطيط الأقساط، وتحويل العملات
            </p>
          </div>
        </div>
      </div>

      {/* Tool Selector Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { id: 'split', label: 'توزيع الدخل 50/30/20', icon: PieChart, color: 'text-emerald-600 dark:text-emerald-400' },
          { id: 'zakat', label: 'حاسبة زكاة المال', icon: Sparkles, color: 'text-teal-600 dark:text-teal-400' },
          { id: 'loan', label: 'حاسبة الأقساط والتمويل', icon: Scale, color: 'text-amber-600 dark:text-amber-400' },
          { id: 'fx', label: 'محول العملات الذكي', icon: ArrowLeftRight, color: 'text-blue-600 dark:text-blue-400' }
        ].map((tool) => {
          const IconComp = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              className={`p-3.5 rounded-2xl border text-right transition flex items-center gap-2.5 ${
                active
                  ? 'bg-white dark:bg-slate-900 border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                  : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              <IconComp className={`w-5 h-5 shrink-0 ${tool.color}`} />
              <span className="text-xs font-bold text-slate-900 dark:text-white">{tool.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tool 1: 50/30/20 Split */}
      {activeTool === 'split' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                إجمالي الدخل الشهري ({currency.symbol})
              </label>
              <input
                type="number"
                value={splitIncome}
                onChange={(e) => setSplitIncome(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-black text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                نسبة الأساسيات ({needsPct}%)
              </label>
              <input
                type="range"
                min="20"
                max="80"
                value={needsPct}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setNeedsPct(val);
                  if (val + wantsPct > 100) setWantsPct(100 - val);
                }}
                className="w-full accent-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                نسبة الرغبات والترفيه ({wantsPct}%)
              </label>
              <input
                type="range"
                min="0"
                max={100 - needsPct}
                value={wantsPct}
                onChange={(e) => setWantsPct(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 block">
                الالتزامات والأساسيات ({needsPct}%)
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {splitAmounts.needs.toLocaleString('ar-EG')} {currency.symbol}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">إيجار، فواتير، طعام، مواصلات</p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300 block">
                الترفيه والرغبات ({wantsPct}%)
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {splitAmounts.wants.toLocaleString('ar-EG')} {currency.symbol}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">خروجات، سفر، مشتريات شخصية</p>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 block">
                الادخار والاستثمار ({savingsPct}%)
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {splitAmounts.savings.toLocaleString('ar-EG')} {currency.symbol}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">أهداف ادخار، طوارئ، سداد ديون</p>
            </div>
          </div>

          {onApplySplitBudget && splitAmounts.total > 0 && (
            <button
              type="button"
              onClick={() => onApplySplitBudget(splitAmounts.needs + splitAmounts.wants)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>اعتماد ({(splitAmounts.needs + splitAmounts.wants).toLocaleString('ar-EG')} {currency.symbol}) كميزانية صرف شهرية تلقائياً</span>
            </button>
          )}
        </div>
      )}

      {/* Tool 2: Zakat Calculator */}
      {activeTool === 'zakat' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">النقد والأرصدة البنكية</label>
              <input type="number" value={zCash} onChange={(e) => setZCash(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">وزن الذهب المدخر (جرام عيار 21)</label>
              <input type="number" value={zGoldGrams} onChange={(e) => setZGoldGrams(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">سعر جرام الذهب عيار 21 اليوم</label>
              <input type="number" value={zGoldPrice} onChange={(e) => setZGoldPrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">ديون مضمونة ليك عند الغير</label>
              <input type="number" value={zReceivables} onChange={(e) => setZReceivables(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">ديون مستحقة عليك</label>
              <input type="number" value={zDebts} onChange={(e) => setZDebts(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/30 border border-teal-200 dark:border-teal-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                صافي الوعاء الزكوي: <strong>{zakatCalc.netWealth.toLocaleString('ar-EG')} {currency.symbol}</strong> • النصاب (85 جم ذهب): <strong>{zakatCalc.nisab.toLocaleString('ar-EG')} {currency.symbol}</strong>
              </p>
              <div className="text-2xl font-black text-teal-700 dark:text-teal-300 mt-1 tabular-nums">
                {zakatCalc.isDue
                  ? `الزكاة الواجبة (2.5%): ${zakatCalc.zakatAmount.toLocaleString('ar-EG')} ${currency.symbol}`
                  : 'المبلغ الحالي أقل من النصاب الشرعي'}
              </div>
            </div>

            {zakatCalc.isDue && onRecordZakatExpense && (
              <button
                type="button"
                onClick={() => onRecordZakatExpense(zakatCalc.zakatAmount)}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition shrink-0"
              >
                تسجيل إخراج الزكاة في السجل
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tool 3: Installment / Loan Calculator */}
      {activeTool === 'loan' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">إجمالي السعر / التمويل</label>
              <input type="number" value={loanPrice} onChange={(e) => setLoanPrice(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">المقدم المدفوع</label>
              <input type="number" value={loanDown} onChange={(e) => setLoanDown(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">الفائدة السنوية (%)</label>
              <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">عدد الشهور</label>
              <input type="number" min="1" max="120" value={loanMonths} onChange={(e) => setLoanMonths(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">القسط الشهري التقريبي</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {loanCalc.monthlyPayment.toLocaleString('ar-EG')} {currency.symbol}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-500">إجمالي الفائدة ({loanCalc.months} شهر)</span>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                {loanCalc.totalInterest.toLocaleString('ar-EG')} {currency.symbol}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-xs font-bold text-slate-500">إجمالي المبلغ المتقسط</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                {loanCalc.totalPayable.toLocaleString('ar-EG')} {currency.symbol}
              </div>
            </div>
          </div>

          {onCreateInstallmentDebt && loanCalc.totalPayable > 0 && (
            <button
              type="button"
              onClick={() => onCreateInstallmentDebt(loanCalc.totalPayable, loanCalc.monthlyPayment, loanCalc.months)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة هذا التمويل لجدول الديون والأقساط</span>
            </button>
          )}
        </div>
      )}

      {/* Tool 4: Currency Converter */}
      {activeTool === 'fx' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">المبلغ</label>
              <input type="number" step="any" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-black text-slate-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">من عملة</label>
              <select value={fxFrom} onChange={(e) => setFxFrom(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">إلى عملة</label>
              <select value={fxTo} onChange={(e) => setFxTo(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-500">نتيجة التحويل التقريبية:</span>
              <div className="text-3xl font-black text-blue-700 dark:text-blue-300 mt-1 tabular-nums">
                {fxResult.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {CURRENCIES.find((c) => c.code === fxTo)?.symbol}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.keys(fxRates).filter((k) => k !== 'EGP').map((code) => (
                <label key={code} className="text-[11px] bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
                  <span className="font-bold text-slate-500">1 {code} =</span>
                  <input
                    type="number"
                    step="0.01"
                    value={fxRates[code]}
                    onChange={(e) => setFxRates((prev) => ({ ...prev, [code]: parseFloat(e.target.value) || 1 }))}
                    className="w-14 bg-transparent font-black text-slate-900 dark:text-white outline-none"
                  />
                  <span className="text-slate-400">ج.م</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
