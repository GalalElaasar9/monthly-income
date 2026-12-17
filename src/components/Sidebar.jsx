import React, { useEffect } from 'react';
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
  Settings,
  ShieldCheck,
  X,
  Moon,
  Sun,
  Eye,
  EyeOff,
  Download,
  User,
  ArrowUpLeft
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSwitchTab,
  totalWalletsBalance = 0,
  currency,
  profileConfig,
  clientsCount = 0,
  dueRecurringCount = 0,
  activeDebtsCount = 0,
  onOpenStudentsModal,
  onOpenAuthModal,
  onOpenAddModal,
  onOpenAddWithdrawal,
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
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseMobile?.();
      }
    };
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e) => {
      if (e.matches) onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    mql.addEventListener('change', handleMediaChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      mql.removeEventListener('change', handleMediaChange);
    };
  }, [isMobileOpen, onCloseMobile]);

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
        ...(profileConfig?.enableClients
          ? [{ id: 'clients', title: profileConfig.clientsLabel || 'العملاء والاشتراكات', icon: Users, badge: clientsCount > 0 ? clientsCount : null }]
          : [])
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
      <div className="space-y-5">
        {isMobile && (
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="bg-gradient-to-tr from-emerald-600 to-teal-400 text-white p-2 rounded-xl shadow-md shadow-emerald-500/20">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <div className="text-base font-black text-slate-900 dark:text-white leading-tight">رصيدي</div>
                <div className="text-[10px] font-medium text-slate-400">منصة الإدارة المالية الذكية</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="إغلاق القائمة الجانبية"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Domain Profile Switcher Pill */}
        <button
          type="button"
          onClick={() => (isMobile ? handleMobileAction(onOpenAuthModal) : onOpenAuthModal?.())}
          className="w-full p-3 rounded-2xl bg-gradient-to-l from-slate-50 to-emerald-50/40 dark:from-slate-800/80 dark:to-emerald-950/30 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-right hover:border-emerald-500/50 hover:shadow-sm transition group"
        >
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span>وضع المنصة النشط</span>
            </span>
            <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate block mt-0.5">
              {profileConfig?.label || 'إدارة مالية شاملة'}
            </span>
          </div>
          <div className="w-7 h-7 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition shrink-0">
            <Settings className="w-3.5 h-3.5" />
          </div>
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
        <nav className="space-y-4">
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
                      if (item.onClick) {
                        item.onClick();
                      } else {
                        onSwitchTab(item.id);
                      }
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

        {/* Mobile Quick Preferences & Account Section */}
        {isMobile && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
            <div className="px-2.5 text-[10px] font-extrabold text-slate-400 tracking-wider mb-1">
              الإعدادات والحساب
            </div>

            {onTogglePrivacyMode && (
              <button
                type="button"
                onClick={onTogglePrivacyMode}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
              >
                <div className="flex items-center gap-2.5">
                  {isPrivacyMode ? <EyeOff className="w-4 h-4 text-indigo-500" /> : <Eye className="w-4 h-4 text-indigo-500" />}
                  <span>{isPrivacyMode ? 'إظهار الأرقام المالية' : 'إخفاء الأرقام (خصوصية)'}</span>
                </div>
              </button>
            )}

            {setDarkMode && (
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
              >
                <div className="flex items-center gap-2.5">
                  {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-500" />}
                  <span>{darkMode ? 'الوضع الفاتح' : 'الوضع الليلي'}</span>
                </div>
                <span className="text-[11px]">{darkMode ? '☀️' : '🌙'}</span>
              </button>
            )}

            {onOpenExportModal && (
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenExportModal)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
              >
                <Download className="w-4 h-4 text-blue-500" />
                <span>نسخ احتياطي وتصدير</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleMobileAction(onOpenAuthModal)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-right transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 font-black text-xs flex items-center justify-center shrink-0">
                  {cloudUser ? cloudUser.email?.charAt(0).toUpperCase() : (currentUser?.avatar || 'ح')}
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate" dir="ltr">
                  {cloudUser?.email || currentUser?.name || 'حسابي'}
                </span>
              </div>
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Total Wallets Vault Card */}
      <button
        type="button"
        onClick={() => {
          onSwitchTab('wallets');
          if (isMobile) onCloseMobile?.();
        }}
        className="mt-4 w-full p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white space-y-1.5 shadow-md border border-slate-800 hover:border-emerald-500/40 transition text-right group relative overflow-hidden shrink-0"
      >
        <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>رصيد المحافظ الإجمالي</span>
          </span>
          <ArrowUpLeft className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-[-2px] group-hover:translate-y-[-2px] transition" />
        </div>
        <div className="text-lg font-black sensitive-amount tabular-nums">
          {totalWalletsBalance.toLocaleString('ar-EG')} <span className="text-xs font-normal opacity-80">{currency.symbol}</span>
        </div>
      </button>
    </>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar (Flush under 72px Navbar with matching glass surface) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 border-l border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl sticky top-16 sm:top-[72px] h-[calc(100vh-4rem)] sm:h-[calc(100vh-72px)] p-4 justify-between overflow-y-auto">
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile & Tablet Slide-Out Sidebar Drawer (Portal to document.body) */}
      {isMobileOpen && typeof document !== 'undefined' && createPortal(
        <div className="lg:hidden fixed inset-0 z-[95] flex" dir="rtl">
          {/* Dimmed Backdrop locking background interactions */}
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fade-in touch-none"
            aria-hidden="true"
          />

          {/* Slide-Out Drawer Panel */}
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية"
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-[85vw] max-w-[320px] h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between p-4 overflow-y-auto overscroll-contain animate-drawer-rtl"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>,
        document.body
      )}
    </>
  );
}
