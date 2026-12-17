import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Wallet,
  Coins,
  PiggyBank,
  Scale,
  BarChart3,
  Repeat,
  Calculator,
  Users,
  Plus,
  ShieldCheck,
  X,
  Moon,
  Sun,
  Eye,
  EyeOff,
  Download,
  User,
  ArrowUpLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  PanelRightClose
} from 'lucide-react';
import { ARABIC_MONTHS } from '../constants';

export default function Sidebar({
  activeTab,
  onSwitchTab,
  totalWalletsBalance = 0,
  currency,
  profileConfig,
  clientsCount = 0,
  dueRecurringCount = 0,
  activeDebtsCount = 0,
  onOpenAuthModal,
  onOpenAddModal,
  onOpenAddWithdrawal,
  selectedMonth = '2026-12',
  setSelectedMonth,
  isMonthPickerOpen = false,
  setIsMonthPickerOpen,
  isDesktopCollapsed = false,
  onToggleDesktopCollapse,
  isMobileOpen = false,
  onCloseMobile,
  darkMode = false,
  setDarkMode,
  isPrivacyMode = false,
  onTogglePrivacyMode,
  onOpenExportModal,
  currentUser,
  cloudUser
}) {
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIndex = Math.max(0, (parseInt(monthStr, 10) || 1) - 1);
  const [pickerYear, setPickerYear] = useState(year);
  const [mobileMounted, setMobileMounted] = useState(false);
  const [mobileActive, setMobileActive] = useState(false);

  useEffect(() => {
    setPickerYear(year);
  }, [year]);

  useEffect(() => {
    let timer;
    if (isMobileOpen) {
      setMobileMounted(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setMobileActive(true);
        });
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setMobileActive(false);
      timer = setTimeout(() => {
        setMobileMounted(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen && !isMonthPickerOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isMonthPickerOpen) setIsMonthPickerOpen?.(false);
        else if (isMobileOpen) onCloseMobile?.();
      }
    };
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e) => {
      if (e.matches && isMobileOpen) onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    mql.addEventListener('change', handleMediaChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      mql.removeEventListener('change', handleMediaChange);
    };
  }, [isMobileOpen, isMonthPickerOpen, onCloseMobile, setIsMonthPickerOpen]);

  const handleSelectMonth = (chosenYear, chosenMonthIndex) => {
    const formatted = `${chosenYear}-${String(chosenMonthIndex + 1).padStart(2, '0')}`;
    setSelectedMonth?.(formatted);
    setIsMonthPickerOpen?.(false);
  };

  const handleJumpToCurrentMonth = () => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = String(now.getMonth() + 1).padStart(2, '0');
    setSelectedMonth?.(`${curYear}-${curMonth}`);
    setPickerYear(curYear);
    setIsMonthPickerOpen?.(false);
  };

  const navGroups = [
    {
      label: 'الإدارة اليومية',
      items: [
        { id: 'incomes', title: 'لوحة التحكم والدخل', icon: Wallet },
        { id: 'withdrawals', title: 'المسحوبات والميزانية', icon: Coins },
        { id: 'recurring', title: 'الفواتير الدورية', icon: Repeat, badge: dueRecurringCount > 0 ? dueRecurringCount : null }
      ]
    },
    {
      label: 'الثروة والالتزامات',
      items: [
        { id: 'wallets', title: 'المحافظ والأهداف', icon: PiggyBank },
        { id: 'debts', title: 'الديون والأقساط', icon: Scale, badge: activeDebtsCount > 0 ? activeDebtsCount : null },
        { id: 'clients', title: profileConfig?.clientsLabel || 'الطلاب والعملاء والاشتراكات', icon: Users, badge: clientsCount > 0 ? clientsCount : null }
      ]
    },
    {
      label: 'الخدمات والتحليلات',
      items: [
        { id: 'tools', title: 'الخدمات والحاسبات', icon: Calculator },
        { id: 'analytics', title: 'التقارير السنوية و PDF', icon: BarChart3 }
      ]
    }
  ];

  const handleMobileAction = (fn) => {
    fn?.();
    onCloseMobile?.();
  };

  const renderSidebarBody = (isMobile = false) => (
    <>
      <div className="space-y-4">
        {/* Brand Header + Close / Collapse Button */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-white p-2 rounded-xl shadow-md shadow-emerald-500/20 shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-base font-black text-slate-900 dark:text-white leading-tight">رصيدي</div>
              <div className="text-[10px] font-medium text-slate-400 truncate">منصة الإدارة المالية الذكية</div>
            </div>
          </div>
          <button
            type="button"
            onClick={isMobile ? onCloseMobile : onToggleDesktopCollapse}
            aria-label="إغلاق القائمة الجانبية"
            title="إغلاق القائمة الجانبية"
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95 shrink-0"
          >
            {isMobile ? <X className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Active Month Picker Trigger (Replaces Navbar Calendar) */}
        <button
          type="button"
          onClick={() => {
            if (isMobile) onCloseMobile?.();
            setIsMonthPickerOpen?.(true);
          }}
          className="w-full p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-right hover:border-emerald-500/50 transition group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block">الشهر المعروض</span>
              <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate block">
                {ARABIC_MONTHS[monthIndex]} {year}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
            تغيير
          </span>
        </button>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => (isMobile ? handleMobileAction(onOpenAddModal) : onOpenAddModal?.())}
            className="btn-shine py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-xs font-bold shadow-sm shadow-emerald-500/20 flex items-center justify-center gap-1 hover:from-emerald-500 hover:to-teal-400 transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>دخل جديد</span>
          </button>
          <button
            type="button"
            onClick={() => (isMobile ? handleMobileAction(onOpenAddWithdrawal) : onOpenAddWithdrawal?.())}
            className="py-2.5 px-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 text-xs font-bold flex items-center justify-center gap-1 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{profileConfig?.kpi?.expenseBtn || 'سحب / مصروف'}</span>
          </button>
        </div>

        {/* Categorized Navigation */}
        <nav className="space-y-3.5">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 text-[10px] font-extrabold text-slate-400/90 tracking-wider">
                {group.label}
              </div>
              {group.items.map((item) => {
                const IconComp = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSwitchTab(item.id);
                      if (isMobile) onCloseMobile?.();
                    }}
                    className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-all group ${
                      isActive
                        ? 'bg-gradient-to-l from-emerald-500/14 via-emerald-500/6 to-transparent dark:from-emerald-500/20 dark:via-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/25 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-l-full bg-emerald-500" />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition ${
                        isActive
                          ? 'bg-emerald-500 text-white shadow-xs shadow-emerald-500/30'
                          : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                      }`}>
                        <IconComp className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{item.title}</span>
                    </div>
                    {item.badge !== null && item.badge !== undefined && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Controls: Quick Utilities + Account + Total Wallets Card */}
      <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5 shrink-0">
        {/* Quick Utilities Row (Privacy, Theme, Export) */}
        <div className="grid grid-cols-3 gap-1.5">
          {onTogglePrivacyMode && (
            <button
              type="button"
              onClick={onTogglePrivacyMode}
              title={isPrivacyMode ? 'إظهار الأرقام المالية' : 'إخفاء الأرقام (خصوصية)'}
              className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95 ${
                isPrivacyMode
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/40'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isPrivacyMode ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
              <span>خصوصية</span>
            </button>
          )}

          {setDarkMode && (
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'الوضع الفاتح' : 'الوضع الليلي'}
              className="py-2 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
              <span>{darkMode ? 'فاتح' : 'ليلي'}</span>
            </button>
          )}

          {onOpenExportModal && (
            <button
              type="button"
              onClick={() => (isMobile ? handleMobileAction(onOpenExportModal) : onOpenExportModal?.())}
              title="نسخ احتياطي وتصدير"
              className="py-2 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
            >
              <Download className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span>تصدير</span>
            </button>
          )}
        </div>

        {/* Account Profile Button */}
        <button
          type="button"
          onClick={() => (isMobile ? handleMobileAction(onOpenAuthModal) : onOpenAuthModal?.())}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-right transition border border-slate-200/70 dark:border-slate-700/70"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 font-black text-xs flex items-center justify-center shrink-0">
              {cloudUser ? cloudUser.email?.charAt(0).toUpperCase() : (currentUser?.avatar || 'ح')}
            </div>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate" dir="ltr">
              {cloudUser?.email || currentUser?.name || 'حسابي'}
            </span>
          </div>
          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>

        {/* Total Wallets Vault Card */}
        <button
          type="button"
          onClick={() => {
            onSwitchTab('wallets');
            if (isMobile) onCloseMobile?.();
          }}
          className="w-full p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white space-y-1 shadow-md border border-slate-800 hover:border-emerald-500/40 transition text-right group relative overflow-hidden"
        >
          <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>رصيد المحافظ الكلي</span>
            </span>
            <ArrowUpLeft className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-[-2px] group-hover:translate-y-[-2px] transition" />
          </div>
          <div className="text-lg font-black sensitive-amount tabular-nums">
            {totalWalletsBalance.toLocaleString('ar-EG')} <span className="text-xs font-normal opacity-80">{currency.symbol}</span>
          </div>
          <div className="text-[10px] text-slate-400">
            اضغط لعرض وتعديل أرصدة المحافظ
          </div>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Right Sidebar (Smooth width, opacity & slide transition on open/close) */}
      <aside
        aria-hidden={isDesktopCollapsed}
        className={`hidden lg:block shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl h-full overflow-hidden transition-[width,opacity,transform,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isDesktopCollapsed
            ? 'lg:w-0 opacity-0 translate-x-4 pointer-events-none border-l-0'
            : 'lg:w-64 xl:w-72 opacity-100 translate-x-0 border-l border-slate-200/80 dark:border-slate-800/80'
        }`}
      >
        <div className="w-64 xl:w-72 h-full flex flex-col justify-between p-4 overflow-y-auto overscroll-contain">
          {renderSidebarBody(false)}
        </div>
      </aside>

      {/* Mobile & Tablet Right Slide-Out Sidebar Drawer (Smooth enter & exit transition via Portal) */}
      {mobileMounted && typeof document !== 'undefined' && createPortal(
        <div className="lg:hidden fixed inset-0 z-[95] flex" dir="rtl">
          <div
            onClick={onCloseMobile}
            className={`fixed inset-0 bg-slate-950/60 backdrop-blur-sm touch-none transition-opacity duration-300 ease-out ${
              mobileActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية"
            onClick={(e) => e.stopPropagation()}
            className={`fixed inset-y-0 right-0 z-10 w-[85vw] max-w-[320px] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between p-4 overflow-y-auto overscroll-contain transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transform ${
              mobileActive ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>,
        document.body
      )}

      {/* Shared Responsive Calendar Picker Modal (Portal to document.body) */}
      {isMonthPickerOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="اختيار الشهر"
          data-scroll-allow="true"
          onClick={() => setIsMonthPickerOpen?.(false)}
          className="fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto touch-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs sm:w-80 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 animate-modal-in"
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPickerYear(pickerYear - 1)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition active:scale-90"
                title="السنة السابقة"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-500" />
                <span>سنة {pickerYear}</span>
              </div>

              <button
                type="button"
                onClick={() => setPickerYear(pickerYear + 1)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition active:scale-90"
                title="السنة القادمة"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-3">
              {ARABIC_MONTHS.map((monthName, idx) => {
                const isCurrentActive = pickerYear === year && idx === monthIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectMonth(pickerYear, idx)}
                    className={`py-2.5 sm:py-2 px-1.5 rounded-xl text-xs font-bold transition-all duration-200 active:scale-95 text-center ${
                      isCurrentActive
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/25'
                        : 'text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300 border border-slate-200/50 dark:border-slate-700/50'
                    }`}
                  >
                    {monthName}
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleJumpToCurrentMonth}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline py-1"
              >
                الشهر الحالي (اليوم)
              </button>

              <button
                type="button"
                onClick={() => setIsMonthPickerOpen?.(false)}
                className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium py-1 px-2"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
