import React, { useMemo } from 'react';
import { ShieldCheck, ArrowLeftRight, Repeat, Calculator, BarChart3, Users, Coins, Scale } from 'lucide-react';
import { computeFinancialHealthScore } from '../utils/finance';
import { DS } from '../designSystem';

export default function FinancialHealthHero({
  receivedTotal = 0,
  totalWithdrawn = 0,
  monthlyGoal = 0,
  budgets = [],
  withdrawals = [],
  savingsGoals = [],
  debts = [],
  dueRecurringCount = 0,
  clientsCount = 0,
  profileConfig,
  onNavigateTab
}) {
  const health = useMemo(
    () =>
      computeFinancialHealthScore({
        receivedTotal,
        totalWithdrawn,
        monthlyGoal,
        budgets,
        withdrawals,
        savingsGoals,
        debts
      }),
    [receivedTotal, totalWithdrawn, monthlyGoal, budgets, withdrawals, savingsGoals, debts]
  );

  const circumference = 2 * Math.PI * 28;
  const strokeDashoffset = circumference - (health.score / 100) * circumference;
  const activeDebtsCount = debts.filter(
    (d) => (parseFloat(d.totalAmount) || 0) > (parseFloat(d.paidAmount) || 0)
  ).length;

  const profileId = profileConfig?.id || 'personal';
  const quickServices = useMemo(() => {
    if (profileId === 'business') {
      return [
        {
          tab: 'clients',
          title: profileConfig?.clientsLabel || 'العملاء والمشتركين',
          sub: `${clientsCount} مشترك مسجل`,
          icon: Users,
          cls: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
        },
        {
          tab: 'withdrawals',
          title: 'مصاريف التشغيل',
          sub: 'التكاليف وسقوف الإنفاق',
          icon: Coins,
          cls: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
        },
        {
          tab: 'recurring',
          title: 'الالتزامات الدورية',
          sub: dueRecurringCount > 0 ? `${dueRecurringCount} مستحق للترحيل` : 'إيجارات ورواتب ثابتة',
          icon: Repeat,
          cls: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400'
        },
        {
          tab: 'analytics',
          title: 'تقارير الأرباح و PDF',
          sub: 'أداء المشروع السنوي',
          icon: BarChart3,
          cls: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
        }
      ];
    }

    if (profileId === 'employee') {
      return [
        {
          tab: 'withdrawals',
          title: 'الميزانية والمصاريف',
          sub: 'سقوف الإنفاق الشهرية',
          icon: Coins,
          cls: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
        },
        {
          tab: 'debts',
          title: 'الأقساط والالتزامات',
          sub: activeDebtsCount > 0 ? `${activeDebtsCount} قسط نشط` : 'تتبع الأقساط والديون',
          icon: Scale,
          cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
        },
        {
          tab: 'wallets',
          title: 'المحافظ والادخار',
          sub: 'الأرصدة وأهداف التوفير',
          icon: ArrowLeftRight,
          cls: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
        },
        {
          tab: 'tools',
          title: 'الحاسبات الذكية',
          sub: 'تقسيم 50/30/20 والأقساط',
          icon: Calculator,
          cls: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400'
        }
      ];
    }

    if (profileId === 'freelancer' || profileId === 'teacher') {
      return [
        {
          tab: 'clients',
          title: profileConfig?.clientsLabel || 'العملاء والاشتراكات',
          sub: `${clientsCount} ${profileConfig?.clientSingular || 'عميل'} مسجل`,
          icon: Users,
          cls: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
        },
        {
          tab: 'wallets',
          title: 'المحافظ والتحويل',
          sub: 'إدارة الأرصدة والأهداف',
          icon: ArrowLeftRight,
          cls: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
        },
        {
          tab: 'recurring',
          title: 'الفواتير الدورية',
          sub: dueRecurringCount > 0 ? `${dueRecurringCount} مستحق للترحيل` : 'العقود والمصاريف المتكررة',
          icon: Repeat,
          cls: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400'
        },
        {
          tab: 'analytics',
          title: 'التقارير و PDF',
          sub: 'مقارنة سنوية شاملة',
          icon: BarChart3,
          cls: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
        }
      ];
    }

    return [
      {
        tab: 'wallets',
        title: 'المحافظ والتحويل',
        sub: 'إدارة الأرصدة والأهداف',
        icon: ArrowLeftRight,
        cls: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
      },
      {
        tab: 'recurring',
        title: 'الفواتير الدورية',
        sub: dueRecurringCount > 0 ? `${dueRecurringCount} مستحق للترحيل` : 'الرواتب والاشتراكات',
        icon: Repeat,
        cls: 'bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400'
      },
      {
        tab: 'tools',
        title: 'الحاسبات الذكية',
        sub: 'زكاة • أقساط • 50/30/20',
        icon: Calculator,
        cls: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400'
      },
      {
        tab: 'analytics',
        title: 'التقارير و PDF',
        sub: 'مقارنة سنوية شاملة',
        icon: BarChart3,
        cls: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
      }
    ];
  }, [profileId, profileConfig, clientsCount, dueRecurringCount, activeDebtsCount]);

  return (
    <div className="mb-6 grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Financial Health Score Card */}
      <div className={`lg:col-span-5 ${DS.surfaces.heroVault} p-5 flex items-center justify-between gap-4`}>
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{profileConfig?.dashboardBadge || 'مؤشر الصحة المالية الذكي'}</span>
          </div>
          <h3 className="text-lg font-black flex items-center gap-2">
            <span>الصحة المالية: {health.label}</span>
          </h3>
          <p className="text-[11px] text-slate-300 leading-relaxed max-w-xs">
            {profileConfig?.heroSubtitle || 'يُحسب تلقائياً بناءً على نسبة التوفير، التزامك بالميزانية، وأهداف الادخار.'}
          </p>
        </div>

        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 68 68">
            <circle cx="34" cy="34" r="28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
            <circle
              cx="34"
              cy="34"
              r="28"
              fill="none"
              stroke={health.color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700"
            />
          </svg>
          <span className="absolute text-base font-black tabular-nums">{health.score}%</span>
        </div>
      </div>

      {/* Quick Services Strip Customized by Workplace */}
      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {quickServices.map((svc) => {
          const IconComp = svc.icon;
          return (
            <button
              key={svc.tab + svc.title}
              type="button"
              onClick={() => onNavigateTab(svc.tab)}
              className="rounded-3xl bg-white dark:bg-slate-900 p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-emerald-500/40 transition text-right flex flex-col justify-between gap-2.5 group"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${svc.cls} group-hover:scale-110 transition`}>
                <IconComp className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">{svc.title}</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{svc.sub}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
