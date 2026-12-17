import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Wallet,
  Plus,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  Download,
  Calendar,
  Menu,
  X,
  User,
  Cloud,
  RefreshCw,
  ArrowDownRight,
  Smartphone,
  Eye,
  EyeOff
} from 'lucide-react';
import { ARABIC_MONTHS } from '../constants';

export default function Navbar({
  selectedMonth,
  setSelectedMonth,
  darkMode,
  setDarkMode,
  isPrivacyMode = false,
  onTogglePrivacyMode,
  currentUser,
  cloudUser,
  isSyncing = false,
  activeTab = 'incomes',
  profileConfig,
  onOpenCloudSync,
  onOpenAuthModal,
  onOpenAddModal,
  onOpenAddWithdrawal,
  onOpenExportModal,
  onOpenInstallModal,
  isMobileSidebarOpen = false,
  onToggleMobileSidebar
}) {
  const TAB_TITLES = {
    incomes: 'لوحة التحكم والدخل',
    withdrawals: 'المسحوبات والميزانية',
    wallets: 'المحافظ والأهداف',
    debts: 'الديون والأقساط',
    recurring: 'الفواتير الدورية',
    clients: profileConfig?.clientsLabel || 'العملاء والاشتراكات',
    tools: 'الخدمات والحاسبات',
    analytics: 'التقارير السنوية و PDF'
  };
  const currentTabTitle = TAB_TITLES[activeTab] || 'لوحة التحكم';
  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1; // 0-based

  // Calendar Picker Popover state
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(year);
  const popoverRef = useRef(null);
  const mobilePopoverRef = useRef(null);
  const buttonRef = useRef(null);
  const mobileMonthButtonRef = useRef(null);

  // Sync picker year when selectedMonth changes
  useEffect(() => {
    setPickerYear(year);
  }, [year]);

  // Handle outside click & Esc key for calendar popover
  useEffect(() => {
    const handleClickOutside = (e) => {
      // Calendar Popover click outside
      if (
        isPickerOpen &&
        !(popoverRef.current && popoverRef.current.contains(e.target)) &&
        !(mobilePopoverRef.current && mobilePopoverRef.current.contains(e.target)) &&
        !(buttonRef.current && buttonRef.current.contains(e.target)) &&
        !(mobileMonthButtonRef.current && mobileMonthButtonRef.current.contains(e.target))
      ) {
        setIsPickerOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsPickerOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPickerOpen]);

  const handleSelectMonth = (chosenYear, chosenMonthIndex) => {
    const formatted = `${chosenYear}-${String(chosenMonthIndex + 1).padStart(2, '0')}`;
    setSelectedMonth(formatted);
    setIsPickerOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleJumpToCurrentMonth = () => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = String(now.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${curYear}-${curMonth}`);
    setPickerYear(curYear);
    setIsPickerOpen(false);
    setIsMobileMenuOpen(false);
  };

  const renderMonthPickerCard = (refObj, extraClass = '') => (
    <div
      ref={refObj}
      onClick={(e) => e.stopPropagation()}
      className={`w-full max-w-xs sm:w-80 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-4 animate-in fade-in zoom-in-95 duration-200 ${extraClass}`}
    >
      {/* Year Navigator */}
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

      {/* 12 Months Grid */}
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

      {/* Quick Action: Current Month Shortcut */}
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
          onClick={() => setIsPickerOpen(false)}
          className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium py-1 px-2"
        >
          إغلاق
        </button>
      </div>
    </div>
  );

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors duration-300">
      <div className="max-w-[1680px] w-full mx-auto px-3 sm:px-6 lg:px-0 relative">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-2 sm:gap-3">
          
          {/* Brand Column (Matches Desktop Sidebar Width on lg+ for unified app shell) */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 lg:w-64 xl:w-72 lg:px-5 lg:h-full lg:border-l lg:border-slate-200/80 dark:lg:border-slate-800/80">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                رصيدي
              </h1>
              <span className="hidden sm:block text-[10px] font-medium text-slate-400 truncate">
                منصة الإدارة المالية الذكية
              </span>
            </div>
          </div>

          {/* Workspace Header Bar (Aligned cleanly with Main Content on lg+) */}
          <div className="flex items-center justify-end lg:justify-between flex-1 min-w-0 lg:px-8 xl:px-10 gap-3">
            {/* Active Page & Profile Breadcrumb (Desktop lg+) */}
            <div className="hidden lg:flex items-center gap-2.5 min-w-0">
              <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                {currentTabTitle}
              </span>
              {profileConfig?.dashboardBadge && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition shrink-0"
                  title="اضغط لتغيير مجال العمل"
                >
                  {profileConfig.dashboardBadge}
                </button>
              )}
            </div>

          {/* Desktop & Tablet Actions (Hidden on Mobile < sm) */}
          <div className="hidden sm:flex items-center gap-1.5 md:gap-2 shrink-0">
            
            {/* Primary Action Button: Context-aware */}
            {activeTab !== 'withdrawals' && (
              <button
                onClick={onOpenAddModal}
                className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs sm:text-sm px-3 lg:px-4 py-2 sm:py-2.5 rounded-xl shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all duration-200 transform active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل دخل</span>
              </button>
            )}

            {/* Cloud Auto-Sync Indicator & Button (Hidden visually; realtime sync remains active in background) */}
            <button
              onClick={onOpenCloudSync}
              className={`hidden items-center gap-1.5 sm:gap-2 px-2.5 lg:px-3 py-2 sm:py-2.5 rounded-xl border text-xs font-bold transition-all duration-200 active:scale-95 shadow-sm ${
                currentUser?.isLocalOnly
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-800 dark:text-amber-300 hover:bg-amber-100'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
              }`}
              title={
                currentUser?.isLocalOnly
                  ? 'أنت تستخدم حساباً محلياً على هذا الجهاز فقط — انقر لربط إيميلك والمزامنة'
                  : 'المزامنة الفورية مفعلة ومعزولة لحسابك (Firebase Cloud Firestore)'
              }
            >
              <Cloud className={`w-4 h-4 ${isSyncing ? 'animate-bounce text-emerald-500' : currentUser?.isLocalOnly ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
              <span className="inline whitespace-nowrap">
                {currentUser?.isLocalOnly
                  ? 'حساب محلي'
                  : (isSyncing ? 'مزامنة فورية...' : 'متزامن لحظياً ⚡')}
              </span>
              <span className={`w-2 h-2 rounded-full ${currentUser?.isLocalOnly ? 'bg-amber-500' : 'bg-emerald-500 ring-2 ring-emerald-500/30 animate-pulse'}`} />
            </button>

            {/* Calendar Icon Button (Desktop/Tablet Popover anchored directly below button) */}
            <div className="relative">
              <button
                ref={buttonRef}
                type="button"
                onClick={() => setIsPickerOpen(!isPickerOpen)}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-2 sm:py-2.5 rounded-xl border transition-all duration-200 active:scale-95 shadow-sm ${
                  isPickerOpen
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/30'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title={`الشهر الحالي: ${ARABIC_MONTHS[monthIndex]} ${year} (انقر للاختيار)`}
              >
                <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs font-bold whitespace-nowrap">
                  {ARABIC_MONTHS[monthIndex]} {year}
                </span>
              </button>

              {isPickerOpen && renderMonthPickerCard(popoverRef, 'hidden sm:block absolute left-0 top-full mt-2 z-50')}
            </div>

            {/* Install PWA App Button (Hidden across all screens per user request) */}
            <button
              onClick={onOpenInstallModal}
              className="hidden items-center gap-1.5 px-3 py-2 sm:py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition active:scale-95 text-xs font-bold shadow-sm"
              title="تثبيت التطبيق على الموبايل"
            >
              <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>تطبيق الموبايل</span>
            </button>

            {/* Privacy Mode Toggle */}
            {onTogglePrivacyMode && (
              <button
                type="button"
                onClick={onTogglePrivacyMode}
                className={`p-2 sm:p-2.5 rounded-xl transition active:scale-90 ${
                  isPrivacyMode
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/40'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title={isPrivacyMode ? 'إظهار الأرقام المالية' : 'وضع الخصوصية (إخفاء الأرقام)'}
              >
                {isPrivacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-90"
              title={darkMode ? "الوضع الفاتح" : "الوضع الليلي"}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Export Button */}
            <button
              onClick={onOpenExportModal}
              className="p-2 sm:p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition active:scale-90"
              title="نسخ احتياطي وتصدير البيانات"
            >
              <Download className="w-4 h-4" />
            </button>

            {/* User Profile Avatar */}
            <button
              onClick={onOpenAuthModal}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-200 dark:bg-slate-700 hover:ring-2 hover:ring-emerald-500 text-slate-800 dark:text-white font-black text-xs flex items-center justify-center transition active:scale-90 shadow-sm shrink-0"
              title="الملف الشخصي والحساب"
            >
              {cloudUser ? (cloudUser.email?.charAt(0).toUpperCase()) : (currentUser?.avatar || 'ح')}
            </button>

            {/* Tablet Sidebar Drawer Trigger (visible sm..lg where desktop Sidebar is collapsed) */}
            <button
              type="button"
              onClick={onToggleMobileSidebar}
              aria-expanded={isMobileSidebarOpen}
              aria-label={isMobileSidebarOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              className={`lg:hidden p-2 sm:p-2.5 rounded-xl border transition-all duration-200 active:scale-95 ${
                isMobileSidebarOpen
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/30'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="القائمة الجانبية"
            >
              {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

          </div>

          {/* Mobile Actions: Primary CTA + Direct Month Picker + Cloud Sync + Hamburger Menu */}
          <div className="flex sm:hidden items-center gap-1.5 shrink-0">
            
            {/* Quick Context CTA */}
            {activeTab === 'withdrawals' ? (
              <button
                onClick={onOpenAddWithdrawal}
                className="flex items-center gap-1 bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-xl shadow-md shadow-rose-500/20 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>سحب</span>
              </button>
            ) : (
              <button
                onClick={onOpenAddModal}
                className="flex items-center gap-1 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-xl shadow-md shadow-emerald-500/20 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>دخل</span>
              </button>
            )}

            {/* Direct Mobile Month Picker Trigger */}
            <button
              ref={mobileMonthButtonRef}
              type="button"
              onClick={() => setIsPickerOpen((prev) => !prev)}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition-all active:scale-95 ${
                isPickerOpen
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
              }`}
              title="تغيير الشهر المعروض"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="whitespace-nowrap">{ARABIC_MONTHS[monthIndex]}</span>
            </button>

            {/* Quick Cloud Sync CTA (Hidden visually; background realtime sync remains active) */}
            <button
              onClick={onOpenCloudSync}
              className={`hidden p-1.5 rounded-xl border transition-all duration-200 active:scale-95 ${
                currentUser?.isLocalOnly
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/80 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700/80 text-emerald-700 dark:text-emerald-300'
              }`}
              title={currentUser?.isLocalOnly ? 'حساب محلي' : 'متزامن لحظياً ⚡'}
            >
              <Cloud className={`w-4 h-4 ${isSyncing ? 'animate-bounce text-emerald-500' : currentUser?.isLocalOnly ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
            </button>

            {/* Sidebar Drawer Trigger */}
            <button
              type="button"
              onClick={onToggleMobileSidebar}
              aria-expanded={isMobileSidebarOpen}
              aria-label={isMobileSidebarOpen ? 'إغلاق القائمة الجانبية' : 'فتح القائمة الجانبية'}
              className={`p-2 rounded-xl border transition-all duration-200 active:scale-95 ${
                isMobileSidebarOpen
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/30'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="القائمة الجانبية"
            >
              {isMobileSidebarOpen ? (
                <X className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>

          </div>
          </div>

        </div>

        {/* Mobile Month Picker Portal (Rendered directly on document.body so backdrop-blur on <header> never clips it!) */}
        {isPickerOpen && typeof document !== 'undefined' && createPortal(
          <div
            onClick={() => setIsPickerOpen(false)}
            className="sm:hidden fixed inset-0 z-[100] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            {renderMonthPickerCard(mobilePopoverRef)}
          </div>,
          document.body
        )}

      </div>
    </header>
  );
}
