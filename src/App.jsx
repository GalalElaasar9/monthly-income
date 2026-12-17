import React, { useState, useEffect, useMemo, useRef } from 'react';
import StatsCards from './components/StatsCards';
import JobsSummaryCards from './components/JobsSummaryCards';
import IncomeCharts from './components/IncomeCharts';
import IncomeTable from './components/IncomeTable';
import IncomeModal from './components/IncomeModal';
import WithdrawalModal from './components/WithdrawalModal';
import WithdrawalsList from './components/WithdrawalsList';
import WithdrawalsPage from './components/WithdrawalsPage';
import { Wallet, Coins, Plus, Calendar, PiggyBank, Scale, BarChart3, Repeat, Calculator, Users, Menu, PanelRightOpen } from 'lucide-react';
import { computeAllWalletsTotal } from './utils/finance';
import Sidebar from './components/Sidebar';
import FinancialHealthHero from './components/FinancialHealthHero';
import WalletsPage from './components/WalletsPage';
import DebtsPage from './components/DebtsPage';
import AnalyticsPage from './components/AnalyticsPage';
import RecurringPage from './components/RecurringPage';
import ToolsPage from './components/ToolsPage';
import ClientsPage from './components/ClientsPage';
import GoalModal from './components/GoalModal';
import ExportModal from './components/ExportModal';
import SmartInsights from './components/SmartInsights';
import StudentModal from './components/StudentModal';
import JobModal from './components/JobModal';
import AuthModal from './components/AuthModal';
import FirebaseModal from './components/FirebaseModal';
import AuthScreen from './components/AuthScreen';
import Toast from './components/Toast';
import ConfirmModal from './components/ConfirmModal';
import InstallPwaModal from './components/InstallPwaModal';
import {
  auth,
  syncUserDataToCloud,
  fetchUserDataFromCloud,
  subscribeToCloudData
} from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  INITIAL_DATA,
  DEFAULT_JOBS,
  DEFAULT_WALLETS,
  INITIAL_STUDENTS,
  DEFAULT_CURRENCY,
  CATEGORIES,
  ARABIC_MONTHS,
  GRADE_DEFAULT_FEES,
  normalizeDateString,
  UNIVERSAL_PROFILE_CONFIG
} from './constants';

const LEGACY_DUMMY_INCOME_IDS = new Set([
  'inc-1', 'inc-2', 'inc-3', 'inc-4', 'inc-5', 'inc-6', 'inc-7',
  'inc-101', 'inc-102', 'inc-103', 'inc-201', 'inc-202', 'inc-301', 'inc-302'
]);
const LEGACY_DUMMY_STUDENT_IDS = new Set(['std-1', 'std-2', 'std-3', 'std-4', 'std-5', 'std-6']);

const createUniqueId = (prefix) => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
};

const getScopedKey = (userId, suffix) => `monthly_income_v2:${userId}:${suffix}`;

const archiveAndClearLegacyGlobalDataKeys = (ownerEmail = '') => {
  try {
    const legacyIncomesRaw = localStorage.getItem('monthly_income_data');
    const legacyStudentsRaw = localStorage.getItem('monthly_income_students');
    const legacyWithdrawalsRaw = localStorage.getItem('monthly_income_withdrawals');
    const legacyJobsRaw = localStorage.getItem('monthly_income_jobs');
    const legacyGoalRaw = localStorage.getItem('monthly_income_goal');

    const legacyIncomes = safeParseArray(legacyIncomesRaw, []).filter((i) => i && !LEGACY_DUMMY_INCOME_IDS.has(i.id));
    const legacyStudents = safeParseArray(legacyStudentsRaw, []).filter((s) => s && !LEGACY_DUMMY_STUDENT_IDS.has(s.id));
    const legacyWithdrawals = safeParseArray(legacyWithdrawalsRaw, []);

    if (
      (legacyIncomes.length > 0 || legacyStudents.length > 0 || legacyWithdrawals.length > 0) &&
      !localStorage.getItem('monthly_income_v2:legacy_backup')
    ) {
      localStorage.setItem(
        'monthly_income_v2:legacy_backup',
        JSON.stringify({
          ownerEmail: (ownerEmail || '').toLowerCase().trim(),
          archivedAt: new Date().toISOString(),
          incomes: legacyIncomes,
          students: legacyStudents,
          withdrawals: legacyWithdrawals,
          jobs: safeParseArray(legacyJobsRaw, DEFAULT_JOBS),
          monthlyGoal: legacyGoalRaw !== null && !isNaN(parseFloat(legacyGoalRaw)) ? parseFloat(legacyGoalRaw) : 0
        })
      );
    }

    localStorage.removeItem('monthly_income_data');
    localStorage.removeItem('monthly_income_students');
    localStorage.removeItem('monthly_income_withdrawals');
    localStorage.removeItem('monthly_income_jobs');
    localStorage.removeItem('monthly_income_goal');
  } catch (e) {}
};

const safeParseArray = (raw, fallback = []) => {
  try {
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const loadScopedUserData = (userId) => {
  const defaultUniversalJobs = UNIVERSAL_PROFILE_CONFIG.defaultJobs;
  if (!userId) {
    return {
      incomes: [],
      students: [],
      clientGroups: [],
      withdrawals: [],
      jobs: defaultUniversalJobs,
      wallets: DEFAULT_WALLETS,
      transfers: [],
      budgets: [],
      savingsGoals: [],
      debts: [],
      recurringBills: [],
      monthlyGoal: 0,
      deletedIds: new Set(),
      dirtyIds: new Set(),
      migratedFromLegacy: false
    };
  }

  let migratedFromLegacy = false;
  const scopedIncomesRaw = localStorage.getItem(getScopedKey(userId, 'incomes'));

  // One-time safe migration ONLY if the stored legacy user email matches this exact userId
  if (scopedIncomesRaw === null) {
    try {
      const savedUserRaw = localStorage.getItem('monthly_income_user');
      const savedUserEmail = savedUserRaw ? (JSON.parse(savedUserRaw)?.email || '').toLowerCase().trim() : '';
      const legacyIncomesRaw = localStorage.getItem('monthly_income_data');
      if (savedUserEmail && savedUserEmail === userId && legacyIncomesRaw !== null) {
        const legacyIncomes = safeParseArray(legacyIncomesRaw, []).filter((i) => i && !LEGACY_DUMMY_INCOME_IDS.has(i.id));
        const legacyStudents = safeParseArray(localStorage.getItem('monthly_income_students'), []).filter((s) => s && !LEGACY_DUMMY_STUDENT_IDS.has(s.id));
        const legacyWithdrawals = safeParseArray(localStorage.getItem('monthly_income_withdrawals'), []);
        const legacyJobs = safeParseArray(localStorage.getItem('monthly_income_jobs'), defaultUniversalJobs);
        const legacyGoalRaw = localStorage.getItem('monthly_income_goal');
        const legacyGoal = legacyGoalRaw !== null && !isNaN(parseFloat(legacyGoalRaw)) ? parseFloat(legacyGoalRaw) : 0;

        localStorage.setItem(getScopedKey(userId, 'incomes'), JSON.stringify(legacyIncomes));
        localStorage.setItem(getScopedKey(userId, 'students'), JSON.stringify(legacyStudents));
        localStorage.setItem(getScopedKey(userId, 'withdrawals'), JSON.stringify(legacyWithdrawals));
        localStorage.setItem(getScopedKey(userId, 'jobs'), JSON.stringify(legacyJobs.length > 0 ? legacyJobs : defaultUniversalJobs));
        localStorage.setItem(getScopedKey(userId, 'goal'), String(legacyGoal));
        archiveAndClearLegacyGlobalDataKeys(savedUserEmail);
        migratedFromLegacy = true;
      } else {
        archiveAndClearLegacyGlobalDataKeys(savedUserEmail);
      }
    } catch {
      archiveAndClearLegacyGlobalDataKeys('');
    }
  }

  const incomes = safeParseArray(localStorage.getItem(getScopedKey(userId, 'incomes')), [])
    .filter((i) => i && !LEGACY_DUMMY_INCOME_IDS.has(i.id));
  const students = safeParseArray(localStorage.getItem(getScopedKey(userId, 'students')), [])
    .filter((s) => s && !LEGACY_DUMMY_STUDENT_IDS.has(s.id));
  const clientGroups = safeParseArray(localStorage.getItem(getScopedKey(userId, 'clientGroups')), []);
  const withdrawals = safeParseArray(localStorage.getItem(getScopedKey(userId, 'withdrawals')), []);
  const parsedJobs = safeParseArray(localStorage.getItem(getScopedKey(userId, 'jobs')), defaultUniversalJobs);
  const jobs = parsedJobs.length > 0 ? parsedJobs : defaultUniversalJobs;
  const parsedWallets = safeParseArray(localStorage.getItem(getScopedKey(userId, 'wallets')), DEFAULT_WALLETS);
  const wallets = parsedWallets.length > 0 ? parsedWallets : DEFAULT_WALLETS;
  const transfers = safeParseArray(localStorage.getItem(getScopedKey(userId, 'transfers')), []);
  const budgets = safeParseArray(localStorage.getItem(getScopedKey(userId, 'budgets')), []);
  const savingsGoals = safeParseArray(localStorage.getItem(getScopedKey(userId, 'savingsGoals')), []);
  const debts = safeParseArray(localStorage.getItem(getScopedKey(userId, 'debts')), []);
  const recurringBills = safeParseArray(localStorage.getItem(getScopedKey(userId, 'recurringBills')), []);
  const savedGoalRaw = localStorage.getItem(getScopedKey(userId, 'goal'));
  const monthlyGoal = savedGoalRaw !== null && !isNaN(parseFloat(savedGoalRaw)) ? parseFloat(savedGoalRaw) : 0;
  const deletedArr = safeParseArray(localStorage.getItem(getScopedKey(userId, 'deletedIds')), []);
  const dirtyArr = safeParseArray(localStorage.getItem(getScopedKey(userId, 'dirtyIds')), []);

  return {
    incomes,
    students,
    clientGroups,
    withdrawals,
    jobs,
    wallets,
    transfers,
    budgets,
    savingsGoals,
    debts,
    recurringBills,
    monthlyGoal,
    deletedIds: new Set(deletedArr),
    dirtyIds: new Set(dirtyArr),
    migratedFromLegacy
  };
};

const saveScopedKey = (userId, suffix, value) => {
  if (!userId) return;
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(getScopedKey(userId, suffix), serialized);
  } catch (e) {
    console.warn('localStorage write warning:', e);
  }
};

// Non-destructive initial union merge:
// - Deleted IDs are never resurrected.
// - Remote Firestore items and local items missing from remote are both preserved.
// - Dirty local edits take precedence over remote versions.
const mergeInitialLists = (remoteArr = [], localArr = [], dirtyIds = new Set(), deletedIds = new Set()) => {
  const map = new Map();
  (remoteArr || []).forEach((item) => {
    if (item && item.id && !deletedIds.has(item.id) && !LEGACY_DUMMY_INCOME_IDS.has(item.id) && !LEGACY_DUMMY_STUDENT_IDS.has(item.id)) {
      map.set(item.id, item);
    }
  });
  (localArr || []).forEach((item) => {
    if (item && item.id && !deletedIds.has(item.id)) {
      if (!map.has(item.id) || dirtyIds.has(item.id)) {
        map.set(item.id, item);
      }
    }
  });
  return Array.from(map.values());
};

// Reconcile live realtime remote snapshot with local list:
// - Deleted IDs are never resurrected.
// - Unsynced local additions/edits (in dirtyIds) are kept over remote snapshot.
const reconcileRemoteList = (remoteArr = [], localArr = [], dirtyIds = new Set(), deletedIds = new Set()) => {
  const map = new Map();
  (remoteArr || []).forEach((item) => {
    if (item && item.id && !deletedIds.has(item.id)) {
      map.set(item.id, item);
    }
  });
  (localArr || []).forEach((item) => {
    if (item && item.id && dirtyIds.has(item.id) && !deletedIds.has(item.id)) {
      map.set(item.id, item);
    }
  });
  return Array.from(map.values());
};

const computeSyncSignature = (data) => {
  try {
    return JSON.stringify({
      incomes: data.incomes || [],
      students: data.students || [],
      clientGroups: data.clientGroups || [],
      withdrawals: data.withdrawals || [],
      jobs: data.jobs || [],
      wallets: data.wallets || [],
      transfers: data.transfers || [],
      budgets: data.budgets || [],
      savingsGoals: data.savingsGoals || [],
      debts: data.debts || [],
      recurringBills: data.recurringBills || [],
      monthlyGoal: data.monthlyGoal || 0
    });
  } catch {
    return '';
  }
};

export default function App() {
  // 1. Toast Notification State
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success', title = '') => {
    setToast({ message, type, title });
  };

  // 2. Custom Confirmation Modal State
  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'نعم، متأكد',
    isDanger: true,
    onConfirm: () => {}
  });

  const openConfirm = ({ title, message, confirmText = 'نعم، متأكد', isDanger = true, onConfirm }) => {
    setConfirmConfig({
      isOpen: true,
      title,
      message,
      confirmText,
      isDanger,
      onConfirm
    });
  };

  // 3. User Authentication State (Gate check)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('monthly_income_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [cloudUser, setCloudUser] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Determine strictly isolated active account identity
  const activeUserId = useMemo(() => {
    const raw = cloudUser?.email || currentUser?.email || '';
    const clean = raw.toLowerCase().trim();
    if (!clean || clean === 'user@example.com') return '';
    return clean;
  }, [cloudUser, currentUser]);

  const isLocalOnlyUser = useMemo(() => {
    if (cloudUser) return false;
    if (!currentUser) return true;
    const email = (currentUser.email || '').toLowerCase().trim();
    return Boolean(currentUser.isLocalOnly) || email === 'local@device.app' || !email;
  }, [cloudUser, currentUser]);

  const cloudSyncId = useMemo(() => {
    if (isLocalOnlyUser || !cloudUser?.uid) return '';
    return cloudUser.uid;
  }, [isLocalOnlyUser, cloudUser?.uid]);

  // Refs for pure, StrictMode-safe mutations and accurate Realtime closures
  const activeUserIdRef = useRef(activeUserId);
  activeUserIdRef.current = activeUserId;
  const cloudSyncIdRef = useRef(cloudSyncId);
  cloudSyncIdRef.current = cloudSyncId;
  const deletedIdsRef = useRef(new Set());
  const dirtyIdsRef = useRef(new Set());
  const lastSyncedSignatureRef = useRef('');

  const persistDirtyIds = (userId) => {
    if (!userId) return;
    saveScopedKey(userId, 'dirtyIds', Array.from(dirtyIdsRef.current).slice(-500));
  };

  // Central cloud synchronization dispatcher (Firebase Cloud Firestore)
  const syncToAllBackends = async (dataPayload, touchedIds = []) => {
    const syncId = cloudSyncIdRef.current;
    const userId = activeUserIdRef.current;
    if (!syncId) return; // Local-only or unauthenticated accounts never sync to cloud

    const emailToSave = cloudUser?.email || currentUser?.email || '';

    try {
      await syncUserDataToCloud(syncId, {
        ...dataPayload,
        ...(emailToSave ? { email: emailToSave } : {})
      });
      touchedIds.forEach((id) => dirtyIdsRef.current.delete(id));
      persistDirtyIds(userId);
      lastSyncedSignatureRef.current = computeSyncSignature({
        incomes: dataPayload.incomes !== undefined ? dataPayload.incomes : incomesRef.current,
        students: dataPayload.students !== undefined ? dataPayload.students : studentsRef.current,
        clientGroups: dataPayload.clientGroups !== undefined ? dataPayload.clientGroups : clientGroupsRef.current,
        withdrawals: dataPayload.withdrawals !== undefined ? dataPayload.withdrawals : withdrawalsRef.current,
        jobs: dataPayload.jobs !== undefined ? dataPayload.jobs : jobsRef.current,
        wallets: dataPayload.wallets !== undefined ? dataPayload.wallets : walletsRef.current,
        transfers: dataPayload.transfers !== undefined ? dataPayload.transfers : transfersRef.current,
        budgets: dataPayload.budgets !== undefined ? dataPayload.budgets : budgetsRef.current,
        savingsGoals: dataPayload.savingsGoals !== undefined ? dataPayload.savingsGoals : savingsGoalsRef.current,
        debts: dataPayload.debts !== undefined ? dataPayload.debts : debtsRef.current,
        recurringBills: dataPayload.recurringBills !== undefined ? dataPayload.recurringBills : recurringBillsRef.current,
        monthlyGoal: dataPayload.monthlyGoal !== undefined ? dataPayload.monthlyGoal : monthlyGoalRef.current
      });
    } catch (err) {
      console.warn('Firebase Firestore sync error:', err);
    }
  };

  // 4. User-Scoped Data States (initialized strictly for activeUserId)
  const initialScopedData = useMemo(() => loadScopedUserData(activeUserId), []);

  const [incomes, setIncomes] = useState(() => initialScopedData.incomes);
  const [jobs, setJobs] = useState(() => initialScopedData.jobs);
  const [students, setStudents] = useState(() => initialScopedData.students);
  const [clientGroups, setClientGroups] = useState(() => initialScopedData.clientGroups);
  const [withdrawals, setWithdrawals] = useState(() => initialScopedData.withdrawals);
  const [wallets, setWallets] = useState(() => initialScopedData.wallets);
  const [transfers, setTransfers] = useState(() => initialScopedData.transfers);
  const [budgets, setBudgets] = useState(() => initialScopedData.budgets);
  const [savingsGoals, setSavingsGoals] = useState(() => initialScopedData.savingsGoals);
  const [debts, setDebts] = useState(() => initialScopedData.debts);
  const [recurringBills, setRecurringBills] = useState(() => initialScopedData.recurringBills);
  const [monthlyGoal, setMonthlyGoal] = useState(() => initialScopedData.monthlyGoal);

  deletedIdsRef.current = initialScopedData.deletedIds;
  dirtyIdsRef.current = initialScopedData.dirtyIds;

  const incomesRef = useRef(incomes);
  incomesRef.current = incomes;
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const clientGroupsRef = useRef(clientGroups);
  clientGroupsRef.current = clientGroups;
  const withdrawalsRef = useRef(withdrawals);
  withdrawalsRef.current = withdrawals;
  const walletsRef = useRef(wallets);
  walletsRef.current = wallets;
  const transfersRef = useRef(transfers);
  transfersRef.current = transfers;
  const budgetsRef = useRef(budgets);
  budgetsRef.current = budgets;
  const savingsGoalsRef = useRef(savingsGoals);
  savingsGoalsRef.current = savingsGoals;
  const debtsRef = useRef(debts);
  debtsRef.current = debts;
  const recurringBillsRef = useRef(recurringBills);
  recurringBillsRef.current = recurringBills;
  const monthlyGoalRef = useRef(monthlyGoal);
  monthlyGoalRef.current = monthlyGoal;

  const profileConfig = UNIVERSAL_PROFILE_CONFIG;

  // 8. Selected Month (YYYY-MM) - Persisted across page refreshes, defaults to current month
  const [selectedMonth, setSelectedMonth] = useState(() => {
    try {
      const saved = localStorage.getItem('monthly_income_selected_month');
      if (saved && /^\d{4}-\d{2}$/.test(saved)) {
        return saved;
      }
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    } catch {
      return '2026-12';
    }
  });

  useEffect(() => {
    try {
      if (selectedMonth && /^\d{4}-\d{2}$/.test(selectedMonth)) {
        localStorage.setItem('monthly_income_selected_month', selectedMonth);
      }
    } catch (e) {}
  }, [selectedMonth]);

  // 9. Active Currency
  const currency = DEFAULT_CURRENCY;

  // 10. Dark Mode State
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('monthly_income_dark_mode');
      return saved !== null ? JSON.parse(saved) : false;
    } catch (e) {
      return false;
    }
  });

  const [isPrivacyMode, setIsPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('monthly_income_privacy_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleTogglePrivacyMode = () => {
    setIsPrivacyMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('monthly_income_privacy_mode', String(next));
      } catch {}
      return next;
    });
  };

  // Active Navigation Tab: 'incomes' | 'withdrawals'
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem('monthly_income_active_tab') || 'incomes';
    } catch {
      return 'incomes';
    }
  });

  const mainScrollRef = useRef(null);

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    try {
      localStorage.setItem('monthly_income_active_tab', tab);
    } catch {}
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  // Modals visibility
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [initialJobIdForModal, setInitialJobIdForModal] = useState('');

  const [isWithdrawalModalOpen, setIsWithdrawalModalOpen] = useState(false);
  const [editingWithdrawal, setEditingWithdrawal] = useState(null);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState(false);

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [initialGroupForStudentModal, setInitialGroupForStudentModal] = useState('');

  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);

  // PWA Install States & Events
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isAppInstalled, setIsAppInstalled] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone PWA mode
    if (
      (typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches) ||
      (typeof navigator !== 'undefined' && navigator.standalone === true)
    ) {
      setIsAppInstalled(true);
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredPrompt(null);
      showToast('تم تثبيت تطبيق رصيدي على هاتفك بنجاح! 📱🎉', 'success');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('جارٍ تثبيت التطبيق على جهازك...', 'info');
      }
      setDeferredPrompt(null);
    } else {
      setIsInstallModalOpen(true);
    }
  };

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('monthly_income_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleDesktopSidebar = () => {
    setIsDesktopSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('monthly_income_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Lock background body scroll whenever any modal/popup or mobile sidebar is open
  const isAnyModalOpen =
    isIncomeModalOpen ||
    isWithdrawalModalOpen ||
    confirmConfig.isOpen ||
    isGoalModalOpen ||
    isExportModalOpen ||
    isAuthModalOpen ||
    isFirebaseModalOpen ||
    isStudentModalOpen ||
    isJobModalOpen ||
    isInstallModalOpen ||
    isMobileSidebarOpen ||
    isMonthPickerOpen;

  // Lock background scroll WITHOUT setting overflow:hidden on body (which breaks sticky Navbar & Sidebar!)
  useEffect(() => {
    if (!isAnyModalOpen) return;

    const lockedScrollY = window.scrollY;
    const lockedScrollX = window.scrollX;
    const mainEl = mainScrollRef.current;
    const lockedMainTop = mainEl ? mainEl.scrollTop : 0;

    const findScrollableInOverlay = (target) => {
      let el = target instanceof Element ? target : null;
      while (el && el !== document.body && el !== document.documentElement) {
        const inOverlay = el.closest('[role="dialog"], [data-scroll-allow="true"]');
        if (!inOverlay) break;
        const style = window.getComputedStyle(el);
        const canScrollY =
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight;
        if (canScrollY) return el;
        el = el.parentElement;
      }
      return null;
    };

    const handleWheel = (e) => {
      if (!findScrollableInOverlay(e.target)) {
        e.preventDefault();
      }
    };

    const handleTouchMove = (e) => {
      if (!findScrollableInOverlay(e.target)) {
        e.preventDefault();
      }
    };

    const handleWindowScroll = () => {
      if (window.scrollY !== lockedScrollY || window.scrollX !== lockedScrollX) {
        window.scrollTo(lockedScrollX, lockedScrollY);
      }
    };

    const handleMainScroll = () => {
      if (mainEl && mainEl.scrollTop !== lockedMainTop) {
        mainEl.scrollTop = lockedMainTop;
      }
    };

    const handleKeyDownScroll = (e) => {
      const scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
      if (!scrollKeys.includes(e.key)) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      if (!findScrollableInOverlay(e.target)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    if (mainEl) mainEl.addEventListener('scroll', handleMainScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDownScroll);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('scroll', handleWindowScroll);
      if (mainEl) mainEl.removeEventListener('scroll', handleMainScroll);
      window.removeEventListener('keydown', handleKeyDownScroll);
    };
  }, [isAnyModalOpen]);

  // Check Firebase Auth state & keep currentUser strictly aligned with verified Firebase user
  useEffect(() => {
    if (!auth) return;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      if (user) {
        const resolvedEmail = (user.email || '').toLowerCase().trim();
        const resolvedName = user.displayName || resolvedEmail.split('@')[0] || 'مستخدم';
        setCurrentUser((prev) => {
          if (
            prev &&
            !prev.isLocalOnly &&
            (prev.email || '').toLowerCase().trim() === resolvedEmail
          ) {
            const aligned = { ...prev, uid: user.uid, isCloud: true, isLocalOnly: false };
            try {
              localStorage.setItem('monthly_income_user', JSON.stringify(aligned));
            } catch (e) {}
            return aligned;
          }
          const updated = {
            name: resolvedName,
            email: resolvedEmail,
            role: 'مستخدم سحابي',
            avatar: resolvedName.charAt(0).toUpperCase(),
            uid: user.uid,
            isCloud: true,
            isLocalOnly: false
          };
          try {
            localStorage.setItem('monthly_income_user', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      } else {
        // Clear cached cloud session when Firebase reports signed out (preserve local-only mode)
        setCurrentUser((prev) => {
          if (prev && prev.isCloud && !prev.isLocalOnly) {
            try {
              localStorage.removeItem('monthly_income_user');
            } catch (e) {}
            return null;
          }
          return prev;
        });
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const [isInitialCloudLoaded, setIsInitialCloudLoaded] = useState(false);

  // 1. Account-Isolated Data Loading + Automatic Firestore Sync & Realtime Listener
  useEffect(() => {
    let isMounted = true;
    const userId = activeUserId;
    const syncId = cloudSyncId;

    // Gate: If no user is logged in, immediately clear in-memory data and do ZERO cloud fetching
    if (!userId) {
      incomesRef.current = [];
      studentsRef.current = [];
      clientGroupsRef.current = [];
      withdrawalsRef.current = [];
      jobsRef.current = UNIVERSAL_PROFILE_CONFIG.defaultJobs;
      walletsRef.current = DEFAULT_WALLETS;
      transfersRef.current = [];
      budgetsRef.current = [];
      savingsGoalsRef.current = [];
      debtsRef.current = [];
      recurringBillsRef.current = [];
      monthlyGoalRef.current = 0;
      deletedIdsRef.current = new Set();
      dirtyIdsRef.current = new Set();
      lastSyncedSignatureRef.current = '';

      setIncomes([]);
      setStudents([]);
      setClientGroups([]);
      setWithdrawals([]);
      setJobs(UNIVERSAL_PROFILE_CONFIG.defaultJobs);
      setWallets(DEFAULT_WALLETS);
      setTransfers([]);
      setBudgets([]);
      setSavingsGoals([]);
      setDebts([]);
      setRecurringBills([]);
      setMonthlyGoal(0);
      setIsSyncing(false);
      setIsInitialCloudLoaded(false);
      return;
    }

    // Load strictly this account's scoped localStorage immediately (prevents cross-account leaks)
    const scopedData = loadScopedUserData(userId);
    incomesRef.current = scopedData.incomes;
    studentsRef.current = scopedData.students;
    clientGroupsRef.current = scopedData.clientGroups;
    withdrawalsRef.current = scopedData.withdrawals;
    jobsRef.current = scopedData.jobs;
    walletsRef.current = scopedData.wallets;
    transfersRef.current = scopedData.transfers;
    budgetsRef.current = scopedData.budgets;
    savingsGoalsRef.current = scopedData.savingsGoals;
    debtsRef.current = scopedData.debts;
    recurringBillsRef.current = scopedData.recurringBills;
    monthlyGoalRef.current = scopedData.monthlyGoal;
    deletedIdsRef.current = scopedData.deletedIds;
    dirtyIdsRef.current = scopedData.dirtyIds;
    lastSyncedSignatureRef.current = '';

    setIncomes(scopedData.incomes);
    setStudents(scopedData.students);
    setClientGroups(scopedData.clientGroups);
    setWithdrawals(scopedData.withdrawals);
    setJobs(scopedData.jobs);
    setWallets(scopedData.wallets);
    setTransfers(scopedData.transfers);
    setBudgets(scopedData.budgets);
    setSavingsGoals(scopedData.savingsGoals);
    setDebts(scopedData.debts);
    setRecurringBills(scopedData.recurringBills);
    setMonthlyGoal(scopedData.monthlyGoal);

    // Local-only mode or unverified session stays strictly on-device
    if (!syncId) {
      setIsSyncing(false);
      setIsInitialCloudLoaded(true);
      return;
    }

    const runAutomaticInitialSync = async () => {
      setIsSyncing(true);
      try {
        let localIncomes = scopedData.incomes;
        let localStudents = scopedData.students;
        let localWithdrawals = scopedData.withdrawals;
        let localJobs = scopedData.jobs;
        let localGoal = scopedData.monthlyGoal;

        const remoteData = await fetchUserDataFromCloud(syncId);
        if (!isMounted || activeUserIdRef.current !== userId) return;

        // Recover archived legacy backup if this exact account (or unclaimed backup) has no local records yet
        if (localIncomes.length === 0 && localStudents.length === 0 && localWithdrawals.length === 0) {
          try {
            const backupRaw = localStorage.getItem('monthly_income_v2:legacy_backup');
            if (backupRaw) {
              const backup = JSON.parse(backupRaw);
              if (backup && (!backup.ownerEmail || backup.ownerEmail === userId)) {
                localIncomes = Array.isArray(backup.incomes) ? backup.incomes : [];
                localStudents = Array.isArray(backup.students) ? backup.students : [];
                localWithdrawals = Array.isArray(backup.withdrawals) ? backup.withdrawals : [];
                if (Array.isArray(backup.jobs) && backup.jobs.length > 0) localJobs = backup.jobs;
                if (backup.monthlyGoal) localGoal = backup.monthlyGoal;
              }
            }
          } catch {}
        }

        const hasLocalData =
          localIncomes.length > 0 ||
          localStudents.length > 0 ||
          scopedData.clientGroups.length > 0 ||
          localWithdrawals.length > 0 ||
          scopedData.transfers.length > 0 ||
          scopedData.budgets.length > 0 ||
          scopedData.savingsGoals.length > 0 ||
          scopedData.debts.length > 0 ||
          scopedData.recurringBills.length > 0;
        const hasRemoteRecords = Boolean(
          remoteData && (
            (Array.isArray(remoteData.incomes) && remoteData.incomes.length > 0) ||
            (Array.isArray(remoteData.students) && remoteData.students.length > 0) ||
            (Array.isArray(remoteData.clientGroups) && remoteData.clientGroups.length > 0) ||
            (Array.isArray(remoteData.withdrawals) && remoteData.withdrawals.length > 0) ||
            (Array.isArray(remoteData.wallets) && remoteData.wallets.length > 0) ||
            (Array.isArray(remoteData.savingsGoals) && remoteData.savingsGoals.length > 0) ||
            (Array.isArray(remoteData.debts) && remoteData.debts.length > 0) ||
            (Array.isArray(remoteData.recurringBills) && remoteData.recurringBills.length > 0) ||
            (Array.isArray(remoteData.budgets) && remoteData.budgets.length > 0)
          )
        );

        if (hasRemoteRecords || hasLocalData) {
          const delSet = deletedIdsRef.current;
          const dirtySet = dirtyIdsRef.current;

          const nextIncomes = mergeInitialLists(remoteData?.incomes, localIncomes, dirtySet, delSet);
          const nextStudents = mergeInitialLists(remoteData?.students, localStudents, dirtySet, delSet);
          const nextClientGroups = mergeInitialLists(remoteData?.clientGroups, scopedData.clientGroups, dirtySet, delSet);
          const nextWithdrawals = mergeInitialLists(remoteData?.withdrawals, localWithdrawals, dirtySet, delSet);
          const nextWallets =
            Array.isArray(remoteData?.wallets) && remoteData.wallets.length > 0
              ? mergeInitialLists(remoteData.wallets, scopedData.wallets, dirtySet, delSet)
              : scopedData.wallets;
          const nextTransfers = mergeInitialLists(remoteData?.transfers, scopedData.transfers, dirtySet, delSet);
          const nextBudgets = mergeInitialLists(remoteData?.budgets, scopedData.budgets, dirtySet, delSet);
          const nextSavings = mergeInitialLists(remoteData?.savingsGoals, scopedData.savingsGoals, dirtySet, delSet);
          const nextDebts = mergeInitialLists(remoteData?.debts, scopedData.debts, dirtySet, delSet);
          const nextRecurring = mergeInitialLists(remoteData?.recurringBills, scopedData.recurringBills, dirtySet, delSet);
          const nextJobs =
            (remoteData?.jobs && remoteData.jobs.length > 0)
              ? remoteData.jobs
              : localJobs;
          const nextGoal = remoteData?.monthlyGoal || localGoal;

          incomesRef.current = nextIncomes;
          studentsRef.current = nextStudents;
          clientGroupsRef.current = nextClientGroups;
          withdrawalsRef.current = nextWithdrawals;
          jobsRef.current = nextJobs;
          walletsRef.current = nextWallets;
          transfersRef.current = nextTransfers;
          budgetsRef.current = nextBudgets;
          savingsGoalsRef.current = nextSavings;
          debtsRef.current = nextDebts;
          recurringBillsRef.current = nextRecurring;
          monthlyGoalRef.current = nextGoal;

          setIncomes(nextIncomes);
          setStudents(nextStudents);
          setClientGroups(nextClientGroups);
          setWithdrawals(nextWithdrawals);
          setJobs(nextJobs);
          setWallets(nextWallets);
          setTransfers(nextTransfers);
          setBudgets(nextBudgets);
          setSavingsGoals(nextSavings);
          setDebts(nextDebts);
          setRecurringBills(nextRecurring);
          setMonthlyGoal(nextGoal);

          saveScopedKey(userId, 'incomes', nextIncomes);
          saveScopedKey(userId, 'students', nextStudents);
          saveScopedKey(userId, 'clientGroups', nextClientGroups);
          saveScopedKey(userId, 'withdrawals', nextWithdrawals);
          saveScopedKey(userId, 'jobs', nextJobs);
          saveScopedKey(userId, 'wallets', nextWallets);
          saveScopedKey(userId, 'transfers', nextTransfers);
          saveScopedKey(userId, 'budgets', nextBudgets);
          saveScopedKey(userId, 'savingsGoals', nextSavings);
          saveScopedKey(userId, 'debts', nextDebts);
          saveScopedKey(userId, 'recurringBills', nextRecurring);
          saveScopedKey(userId, 'goal', String(nextGoal));

          const mergedSig = computeSyncSignature({
            incomes: nextIncomes,
            students: nextStudents,
            clientGroups: nextClientGroups,
            withdrawals: nextWithdrawals,
            jobs: nextJobs,
            wallets: nextWallets,
            transfers: nextTransfers,
            budgets: nextBudgets,
            savingsGoals: nextSavings,
            debts: nextDebts,
            recurringBills: nextRecurring,
            monthlyGoal: nextGoal
          });
          lastSyncedSignatureRef.current = mergedSig;

          const remoteSig = remoteData ? computeSyncSignature({
            incomes: remoteData.incomes || [],
            students: remoteData.students || [],
            clientGroups: remoteData.clientGroups || [],
            withdrawals: remoteData.withdrawals || [],
            jobs: (remoteData.jobs && remoteData.jobs.length > 0) ? remoteData.jobs : localJobs,
            wallets: remoteData.wallets || scopedData.wallets,
            transfers: remoteData.transfers || [],
            budgets: remoteData.budgets || [],
            savingsGoals: remoteData.savingsGoals || [],
            debts: remoteData.debts || [],
            recurringBills: remoteData.recurringBills || [],
            monthlyGoal: remoteData.monthlyGoal || localGoal
          }) : '';

          // Push back to Firestore if dirty or remote was missing local/legacy records
          if (dirtySet.size > 0 || !hasRemoteRecords || mergedSig !== remoteSig) {
            await syncUserDataToCloud(syncId, {
              email: activeUserIdRef.current,
              incomes: nextIncomes,
              students: nextStudents,
              clientGroups: nextClientGroups,
              withdrawals: nextWithdrawals,
              jobs: nextJobs,
              wallets: nextWallets,
              transfers: nextTransfers,
              budgets: nextBudgets,
              savingsGoals: nextSavings,
              debts: nextDebts,
              recurringBills: nextRecurring,
              monthlyGoal: nextGoal
            });
            dirtyIdsRef.current.clear();
            persistDirtyIds(userId);
          }
        }
      } catch (err) {
        console.warn('Auto Firestore sync on mount:', err);
      } finally {
        if (isMounted) {
          setIsSyncing(false);
          setIsInitialCloudLoaded(true);
        }
      }
    };

    runAutomaticInitialSync();

    // 2. Real-time Firestore Subscription strictly scoped to this uid
    const unsubscribeFirestore = subscribeToCloudData(syncId, (remoteData) => {
      if (!isMounted || !remoteData || activeUserIdRef.current !== userId) return;

      const delSet = deletedIdsRef.current;
      const dirtySet = dirtyIdsRef.current;

      const nextIncomes = Array.isArray(remoteData.incomes)
        ? reconcileRemoteList(remoteData.incomes, incomesRef.current, dirtySet, delSet)
        : incomesRef.current;
      const nextStudents = Array.isArray(remoteData.students)
        ? reconcileRemoteList(remoteData.students, studentsRef.current, dirtySet, delSet)
        : studentsRef.current;
      const nextClientGroups = Array.isArray(remoteData.clientGroups)
        ? reconcileRemoteList(remoteData.clientGroups, clientGroupsRef.current, dirtySet, delSet)
        : clientGroupsRef.current;
      const nextWithdrawals = Array.isArray(remoteData.withdrawals)
        ? reconcileRemoteList(remoteData.withdrawals, withdrawalsRef.current, dirtySet, delSet)
        : withdrawalsRef.current;
      const nextJobs = (Array.isArray(remoteData.jobs) && remoteData.jobs.length > 0)
        ? remoteData.jobs
        : jobsRef.current;
      const nextWallets = Array.isArray(remoteData.wallets) && remoteData.wallets.length > 0
        ? reconcileRemoteList(remoteData.wallets, walletsRef.current, dirtySet, delSet)
        : walletsRef.current;
      const nextTransfers = Array.isArray(remoteData.transfers)
        ? reconcileRemoteList(remoteData.transfers, transfersRef.current, dirtySet, delSet)
        : transfersRef.current;
      const nextBudgets = Array.isArray(remoteData.budgets)
        ? reconcileRemoteList(remoteData.budgets, budgetsRef.current, dirtySet, delSet)
        : budgetsRef.current;
      const nextSavings = Array.isArray(remoteData.savingsGoals)
        ? reconcileRemoteList(remoteData.savingsGoals, savingsGoalsRef.current, dirtySet, delSet)
        : savingsGoalsRef.current;
      const nextDebts = Array.isArray(remoteData.debts)
        ? reconcileRemoteList(remoteData.debts, debtsRef.current, dirtySet, delSet)
        : debtsRef.current;
      const nextRecurring = Array.isArray(remoteData.recurringBills)
        ? reconcileRemoteList(remoteData.recurringBills, recurringBillsRef.current, dirtySet, delSet)
        : recurringBillsRef.current;
      const nextGoal = remoteData.monthlyGoal || monthlyGoalRef.current;

      // Ignore self-echo when nothing actually changed
      const incomingSignature = computeSyncSignature({
        incomes: nextIncomes,
        students: nextStudents,
        clientGroups: nextClientGroups,
        withdrawals: nextWithdrawals,
        jobs: nextJobs,
        wallets: nextWallets,
        transfers: nextTransfers,
        budgets: nextBudgets,
        savingsGoals: nextSavings,
        debts: nextDebts,
        recurringBills: nextRecurring,
        monthlyGoal: nextGoal
      });
      if (incomingSignature && incomingSignature === lastSyncedSignatureRef.current && dirtySet.size === 0) {
        return;
      }

      lastSyncedSignatureRef.current = incomingSignature;

      if (Array.isArray(remoteData.incomes)) {
        incomesRef.current = nextIncomes;
        setIncomes(nextIncomes);
        saveScopedKey(userId, 'incomes', nextIncomes);
      }
      if (Array.isArray(remoteData.students)) {
        studentsRef.current = nextStudents;
        setStudents(nextStudents);
        saveScopedKey(userId, 'students', nextStudents);
      }
      if (Array.isArray(remoteData.clientGroups)) {
        clientGroupsRef.current = nextClientGroups;
        setClientGroups(nextClientGroups);
        saveScopedKey(userId, 'clientGroups', nextClientGroups);
      }
      if (Array.isArray(remoteData.withdrawals)) {
        withdrawalsRef.current = nextWithdrawals;
        setWithdrawals(nextWithdrawals);
        saveScopedKey(userId, 'withdrawals', nextWithdrawals);
      }
      if (Array.isArray(remoteData.jobs) && remoteData.jobs.length > 0) {
        jobsRef.current = nextJobs;
        setJobs(nextJobs);
        saveScopedKey(userId, 'jobs', nextJobs);
      }
      if (Array.isArray(remoteData.wallets) && remoteData.wallets.length > 0) {
        walletsRef.current = nextWallets;
        setWallets(nextWallets);
        saveScopedKey(userId, 'wallets', nextWallets);
      }
      if (Array.isArray(remoteData.transfers)) {
        transfersRef.current = nextTransfers;
        setTransfers(nextTransfers);
        saveScopedKey(userId, 'transfers', nextTransfers);
      }
      if (Array.isArray(remoteData.budgets)) {
        budgetsRef.current = nextBudgets;
        setBudgets(nextBudgets);
        saveScopedKey(userId, 'budgets', nextBudgets);
      }
      if (Array.isArray(remoteData.savingsGoals)) {
        savingsGoalsRef.current = nextSavings;
        setSavingsGoals(nextSavings);
        saveScopedKey(userId, 'savingsGoals', nextSavings);
      }
      if (Array.isArray(remoteData.debts)) {
        debtsRef.current = nextDebts;
        setDebts(nextDebts);
        saveScopedKey(userId, 'debts', nextDebts);
      }
      if (Array.isArray(remoteData.recurringBills)) {
        recurringBillsRef.current = nextRecurring;
        setRecurringBills(nextRecurring);
        saveScopedKey(userId, 'recurringBills', nextRecurring);
      }
      if (remoteData.monthlyGoal !== undefined) {
        monthlyGoalRef.current = nextGoal;
        setMonthlyGoal(nextGoal);
        saveScopedKey(userId, 'goal', String(nextGoal));
      }
    });

    return () => {
      isMounted = false;
      unsubscribeFirestore();
    };
  }, [activeUserId, cloudSyncId]);

  // Explicit Manual Push: Push current device state to Cloud
  const handleManualPushToCloud = async () => {
    const syncId = cloudSyncIdRef.current;
    const userId = activeUserIdRef.current;
    if (!syncId) {
      showToast('أنت تستخدم حساباً محلياً غير مرتبط بالسحابة. سجل دخول بحساب Google أو بريد إلكتروني للمزامنة.', 'info');
      return;
    }

    setIsSyncing(true);
    try {
      const payload = {
        incomes: incomesRef.current,
        jobs: jobsRef.current,
        students: studentsRef.current,
        clientGroups: clientGroupsRef.current,
        withdrawals: withdrawalsRef.current,
        wallets: walletsRef.current,
        transfers: transfersRef.current,
        budgets: budgetsRef.current,
        savingsGoals: savingsGoalsRef.current,
        debts: debtsRef.current,
        recurringBills: recurringBillsRef.current,
        monthlyGoal: monthlyGoalRef.current
      };

      await syncUserDataToCloud(syncId, {
        ...payload,
        email: activeUserIdRef.current
      });
      dirtyIdsRef.current.clear();
      persistDirtyIds(userId);
      lastSyncedSignatureRef.current = computeSyncSignature(payload);

      showToast(`تم رفع ومزامنة كافة بيانات هذا الحساب بنجاح (${payload.incomes.length} إيراد، ${payload.students.length} طالب، ${payload.withdrawals.length} سحب) ⚡`, 'success');
    } catch (err) {
      console.error(err);
      showToast('حدث خطأ أثناء الرفع إلى السحابة: ' + (err.message || 'خطأ غير معروف'), 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Explicit Manual Pull: Fetch latest data from Firestore and merge safely
  const handleManualPullFromCloud = async () => {
    const syncId = cloudSyncIdRef.current;
    const userId = activeUserIdRef.current;
    if (!syncId || !userId) {
      showToast('أنت تستخدم حساباً محلياً غير مرتبط بالسحابة.', 'info');
      return;
    }

    setIsSyncing(true);
    try {
      const remoteData = await fetchUserDataFromCloud(syncId);

      if (remoteData) {
        const nextIncomes = mergeInitialLists(remoteData?.incomes, incomesRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextStudents = mergeInitialLists(remoteData?.students, studentsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextClientGroups = mergeInitialLists(remoteData?.clientGroups, clientGroupsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextWithdrawals = mergeInitialLists(remoteData?.withdrawals, withdrawalsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextWallets =
          Array.isArray(remoteData?.wallets) && remoteData.wallets.length > 0
            ? mergeInitialLists(remoteData.wallets, walletsRef.current, dirtyIdsRef.current, deletedIdsRef.current)
            : walletsRef.current;
        const nextTransfers = mergeInitialLists(remoteData?.transfers, transfersRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextBudgets = mergeInitialLists(remoteData?.budgets, budgetsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextSavings = mergeInitialLists(remoteData?.savingsGoals, savingsGoalsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextDebts = mergeInitialLists(remoteData?.debts, debtsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextRecurring = mergeInitialLists(remoteData?.recurringBills, recurringBillsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextJobs =
          (remoteData?.jobs && remoteData.jobs.length > 0)
            ? remoteData.jobs
            : jobsRef.current;
        const nextGoal = remoteData?.monthlyGoal || monthlyGoalRef.current;

        incomesRef.current = nextIncomes;
        studentsRef.current = nextStudents;
        clientGroupsRef.current = nextClientGroups;
        withdrawalsRef.current = nextWithdrawals;
        jobsRef.current = nextJobs;
        walletsRef.current = nextWallets;
        transfersRef.current = nextTransfers;
        budgetsRef.current = nextBudgets;
        savingsGoalsRef.current = nextSavings;
        debtsRef.current = nextDebts;
        recurringBillsRef.current = nextRecurring;
        monthlyGoalRef.current = nextGoal;
        dirtyIdsRef.current.clear();
        persistDirtyIds(userId);

        setIncomes(nextIncomes);
        setStudents(nextStudents);
        setClientGroups(nextClientGroups);
        setWithdrawals(nextWithdrawals);
        setJobs(nextJobs);
        setWallets(nextWallets);
        setTransfers(nextTransfers);
        setBudgets(nextBudgets);
        setSavingsGoals(nextSavings);
        setDebts(nextDebts);
        setRecurringBills(nextRecurring);
        setMonthlyGoal(nextGoal);

        saveScopedKey(userId, 'incomes', nextIncomes);
        saveScopedKey(userId, 'students', nextStudents);
        saveScopedKey(userId, 'clientGroups', nextClientGroups);
        saveScopedKey(userId, 'withdrawals', nextWithdrawals);
        saveScopedKey(userId, 'jobs', nextJobs);
        saveScopedKey(userId, 'wallets', nextWallets);
        saveScopedKey(userId, 'transfers', nextTransfers);
        saveScopedKey(userId, 'budgets', nextBudgets);
        saveScopedKey(userId, 'savingsGoals', nextSavings);
        saveScopedKey(userId, 'debts', nextDebts);
        saveScopedKey(userId, 'recurringBills', nextRecurring);
        saveScopedKey(userId, 'goal', String(nextGoal));

        lastSyncedSignatureRef.current = computeSyncSignature({
          incomes: nextIncomes,
          students: nextStudents,
          clientGroups: nextClientGroups,
          withdrawals: nextWithdrawals,
          jobs: nextJobs,
          wallets: nextWallets,
          transfers: nextTransfers,
          budgets: nextBudgets,
          savingsGoals: nextSavings,
          debts: nextDebts,
          recurringBills: nextRecurring,
          monthlyGoal: nextGoal
        });

        showToast(`تم تحديث وجلب كافة البيانات من السحابة بنجاح (${nextIncomes.length} إيراد، ${nextWithdrawals.length} سحب، ${nextWallets.length} محافظ)! 🔄`, 'success');
      } else {
        showToast('لم يتم العثور على بيانات مخزنة في السحابة لهذا الحساب.', 'info');
      }
    } catch (err) {
      console.error(err);
      showToast('حدث خطأ أثناء جلب البيانات من السحابة: ' + (err.message || 'خطأ غير معروف'), 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('monthly_income_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('monthly_income_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('monthly_income_currency', currency.code);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('monthly_income_dark_mode', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Calculations for selected month
  const currentMonthIncomes = useMemo(() => {
    const normSelected = normalizeDateString(selectedMonth);
    return incomes.filter((item) => {
      if (!item || !item.date) return false;
      const normDate = normalizeDateString(item.date);
      return normDate.startsWith(normSelected);
    });
  }, [incomes, selectedMonth]);

  const receivedTotal = useMemo(() => {
    return currentMonthIncomes
      .filter((i) => i.status === 'received')
      .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  }, [currentMonthIncomes]);

  const pendingTotal = useMemo(() => {
    return currentMonthIncomes
      .filter((i) => i.status === 'pending')
      .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);
  }, [currentMonthIncomes]);

  const overallTotal = receivedTotal + pendingTotal;

  // Withdrawals Calculations for selected month
  const currentMonthWithdrawals = useMemo(() => {
    const normSelected = normalizeDateString(selectedMonth);
    return withdrawals.filter((w) => {
      if (!w || !w.date) return false;
      const normDate = normalizeDateString(w.date);
      return normDate.startsWith(normSelected);
    });
  }, [withdrawals, selectedMonth]);

  const totalWithdrawn = useMemo(() => {
    return currentMonthWithdrawals.reduce((sum, w) => sum + (parseFloat(w.amount) || 0), 0);
  }, [currentMonthWithdrawals]);

  const netRemaining = receivedTotal - totalWithdrawn;

  const itemCount = {
    received: currentMonthIncomes.filter((i) => i.status === 'received').length,
    pending: currentMonthIncomes.filter((i) => i.status === 'pending').length,
  };

  // Category breakdown for current month
  const categoryBreakdown = useMemo(() => {
    const map = {};
    CATEGORIES.forEach((c) => {
      map[c.id] = 0;
    });

    currentMonthIncomes.forEach((item) => {
      const amt = parseFloat(item.amount) || 0;
      if (map[item.category] !== undefined) {
        map[item.category] += amt;
      } else {
        map[item.category] = (map[item.category] || 0) + amt;
      }
    });

    return Object.keys(map).map((catId) => ({
      category: catId,
      total: map[catId],
    }));
  }, [currentMonthIncomes]);

  // Monthly Trend Data
  const monthlyTrendData = useMemo(() => {
    const [yStr, mStr] = selectedMonth.split('-');
    const currentYear = parseInt(yStr, 10);
    const currentMonth = parseInt(mStr, 10);

    const months = [];
    for (let i = 5; i >= 0; i--) {
      let m = currentMonth - i;
      let y = currentYear;
      while (m <= 0) {
        m += 12;
        y -= 1;
      }
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const label = `${ARABIC_MONTHS[m - 1]} ${y === currentYear ? '' : y}`;
      
      const monthTotal = incomes
        .filter((item) => item.date && item.date.startsWith(key))
        .reduce((acc, curr) => acc + (parseFloat(curr.amount) || 0), 0);

      months.push({
        key,
        monthLabel: label,
        total: monthTotal,
      });
    }
    return months;
  }, [incomes, selectedMonth]);

  // Current Month Name in Arabic
  const currentMonthName = useMemo(() => {
    const monthIndex = parseInt(selectedMonth.split('-')[1], 10) - 1;
    return ARABIC_MONTHS[monthIndex] || '';
  }, [selectedMonth]);

  // Detect latest month that has recorded incomes or withdrawals
  const latestDataMonth = useMemo(() => {
    const months = new Set();
    incomes.forEach((i) => {
      const norm = normalizeDateString(i?.date);
      if (norm && norm.length >= 7) months.add(norm.slice(0, 7));
    });
    withdrawals.forEach((w) => {
      const norm = normalizeDateString(w?.date);
      if (norm && norm.length >= 7) months.add(norm.slice(0, 7));
    });
    const sorted = Array.from(months).sort();
    return sorted.length > 0 ? sorted[sorted.length - 1] : '';
  }, [incomes, withdrawals]);

  const hasAutoJumpedMonthRef = useRef(false);
  useEffect(() => {
    if (
      !hasAutoJumpedMonthRef.current &&
      isInitialCloudLoaded &&
      latestDataMonth &&
      latestDataMonth !== selectedMonth &&
      currentMonthIncomes.length === 0 &&
      currentMonthWithdrawals.length === 0
    ) {
      hasAutoJumpedMonthRef.current = true;
      setSelectedMonth(latestDataMonth);
    }
  }, [isInitialCloudLoaded, latestDataMonth, selectedMonth, currentMonthIncomes.length, currentMonthWithdrawals.length]);

  // Income Operations (StrictMode-safe, pure state updates, scoped persistence)
  const handleSaveIncome = (incomeData) => {
    const userId = activeUserIdRef.current;
    const safeDate = normalizeDateString(incomeData.date) || new Date().toISOString().split('T')[0];
    const safeItem = {
      ...incomeData,
      id: incomeData.id || createUniqueId('inc'),
      date: safeDate
    };

    // If the record belongs to another month, switch to it so the user sees it immediately
    if (safeDate.length >= 7) {
      const itemMonth = safeDate.slice(0, 7);
      if (itemMonth !== selectedMonth) {
        setSelectedMonth(itemMonth);
      }
    }

    const prev = incomesRef.current;
    const existingIndex = prev.findIndex((i) => i.id === safeItem.id);
    const updated =
      existingIndex >= 0
        ? prev.map((item, idx) => (idx === existingIndex ? safeItem : item))
        : [safeItem, ...prev];

    deletedIdsRef.current.delete(safeItem.id);
    dirtyIdsRef.current.add(safeItem.id);
    incomesRef.current = updated;
    setIncomes(updated);
    saveScopedKey(userId, 'incomes', updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);

    syncToAllBackends({ incomes: updated }, [safeItem.id]);
    showToast(editingIncome ? 'تم حفظ التعديلات بنجاح' : 'تم تسجيل الدخل الجديد بنجاح!', 'success');
  };

  const handleDeleteIncome = (id) => {
    const target = incomesRef.current.find((i) => i.id === id);
    openConfirm({
      title: 'حذف بند الدخل',
      message: `هل أنت متأكد من حذف البند "${target?.title || ''}"؟`,
      confirmText: 'نعم، حذف',
      isDanger: true,
      onConfirm: () => {
        const userId = activeUserIdRef.current;
        deletedIdsRef.current.add(id);
        dirtyIdsRef.current.delete(id);
        const updated = incomesRef.current.filter((i) => i.id !== id);
        incomesRef.current = updated;
        setIncomes(updated);
        saveScopedKey(userId, 'incomes', updated);
        saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
        persistDirtyIds(userId);
        syncToAllBackends({ incomes: updated });
        showToast('تم حذف البند بنجاح', 'info');
      }
    });
  };

  const handleToggleStatus = (id, explicitStatus, explicitWalletId) => {
    const userId = activeUserIdRef.current;
    let nextToastText = '';
    const updated = incomesRef.current.map((item) => {
      if (item.id === id) {
        const nextStatus = explicitStatus || (item.status === 'received' ? 'pending' : 'received');
        const nextWalletId = explicitWalletId !== undefined ? (explicitWalletId || null) : item.walletId;
        nextToastText = nextStatus === 'received'
          ? `تم تحديث حالة "${item.title}" إلى مُستلم ✅`
          : `تم تحديث حالة "${item.title}" إلى معلق ⏳`;
        return { ...item, status: nextStatus, ...(nextWalletId !== undefined ? { walletId: nextWalletId } : {}) };
      }
      return item;
    });

    dirtyIdsRef.current.add(id);
    incomesRef.current = updated;
    setIncomes(updated);
    saveScopedKey(userId, 'incomes', updated);
    persistDirtyIds(userId);
    syncToAllBackends({ incomes: updated }, [id]);

    if (nextToastText) showToast(nextToastText, 'info');
  };

  // Student Operations
  const handleSaveStudent = (studentData) => {
    const userId = activeUserIdRef.current;
    const safeStudent = {
      ...studentData,
      id: studentData.id || createUniqueId('std')
    };
    const prev = studentsRef.current;
    const index = prev.findIndex((s) => s.id === safeStudent.id);
    const updated =
      index >= 0
        ? prev.map((s, idx) => (idx === index ? safeStudent : s))
        : [...prev, safeStudent];

    deletedIdsRef.current.delete(safeStudent.id);
    dirtyIdsRef.current.add(safeStudent.id);
    studentsRef.current = updated;
    setStudents(updated);
    saveScopedKey(userId, 'students', updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));

    const patch = { students: updated };
    const touchedIds = [safeStudent.id];
    const cleanGrade = (safeStudent.grade || '').trim();

    // Sync any recorded payment for this student in the selected month so edited fee reflects immediately in calculations
    if (index >= 0) {
      const normSelected = normalizeDateString(selectedMonth);
      let updatedIncomes = incomesRef.current;
      let incomesChanged = false;
      updatedIncomes = updatedIncomes.map((inc) => {
        if (
          inc.studentId === safeStudent.id &&
          inc.status === 'received' &&
          normalizeDateString(inc.date).startsWith(normSelected)
        ) {
          incomesChanged = true;
          dirtyIdsRef.current.add(inc.id);
          touchedIds.push(inc.id);
          return {
            ...inc,
            amount: Number(safeStudent.monthlyFee) || 0,
            studentName: safeStudent.name,
            client: safeStudent.name,
            title: `اشتراك شهر ${currentMonthName} - ${safeStudent.name}`,
            notes: `${profileConfig.groupLabel}: ${cleanGrade || 'عام'}`
          };
        }
        return inc;
      });
      if (incomesChanged) {
        incomesRef.current = updatedIncomes;
        setIncomes(updatedIncomes);
        saveScopedKey(userId, 'incomes', updatedIncomes);
        patch.incomes = updatedIncomes;
      }
    }

    if (
      cleanGrade &&
      cleanGrade !== 'عام' &&
      !clientGroupsRef.current.some((g) => g.label.toLowerCase() === cleanGrade.toLowerCase())
    ) {
      const newGroup = {
        id: createUniqueId('grp'),
        label: cleanGrade,
        defaultFee: GRADE_DEFAULT_FEES[cleanGrade] || Number(safeStudent.monthlyFee) || 0
      };
      const updatedGroups = [...clientGroupsRef.current, newGroup];
      dirtyIdsRef.current.add(newGroup.id);
      touchedIds.push(newGroup.id);
      clientGroupsRef.current = updatedGroups;
      setClientGroups(updatedGroups);
      saveScopedKey(userId, 'clientGroups', updatedGroups);
      patch.clientGroups = updatedGroups;
    }

    persistDirtyIds(userId);
    syncToAllBackends(patch, touchedIds);
  };

  const handleAddClientGroup = ({ label, defaultFee = 0 }) => {
    const userId = activeUserIdRef.current;
    const cleanLabel = (label || '').trim();
    if (!cleanLabel) return;
    const newGroup = {
      id: createUniqueId('grp'),
      label: cleanLabel,
      defaultFee: Number(defaultFee) || 0
    };
    const updated = [...clientGroupsRef.current, newGroup];
    deletedIdsRef.current.delete(newGroup.id);
    dirtyIdsRef.current.add(newGroup.id);
    clientGroupsRef.current = updated;
    setClientGroups(updated);
    saveScopedKey(userId, 'clientGroups', updated);
    persistDirtyIds(userId);
    syncToAllBackends({ clientGroups: updated }, [newGroup.id]);
    showToast(`تمت إضافة فئة "${cleanLabel}" بنجاح`, 'success');
  };

  const handleUpdateClientGroup = (targetLabel, { label: nextLabelInput, defaultFee }) => {
    const userId = activeUserIdRef.current;
    const cleanTarget = (targetLabel || '').trim();
    const cleanNextLabel = (nextLabelInput || cleanTarget).trim();
    const resolvedFee = Math.max(0, Number(defaultFee) || 0);
    if (!cleanTarget || !cleanNextLabel) return;

    const prevGroups = clientGroupsRef.current;
    const existingIdx = prevGroups.findIndex((g) => g.label.toLowerCase() === cleanTarget.toLowerCase());
    let updatedGroups;
    let touchedGroupId;

    if (existingIdx >= 0) {
      touchedGroupId = prevGroups[existingIdx].id;
      updatedGroups = prevGroups.map((g, idx) =>
        idx === existingIdx ? { ...g, label: cleanNextLabel, defaultFee: resolvedFee } : g
      );
    } else {
      touchedGroupId = createUniqueId('grp');
      updatedGroups = [...prevGroups, { id: touchedGroupId, label: cleanNextLabel, defaultFee: resolvedFee }];
    }

    deletedIdsRef.current.delete(touchedGroupId);
    dirtyIdsRef.current.add(touchedGroupId);
    clientGroupsRef.current = updatedGroups;
    setClientGroups(updatedGroups);
    saveScopedKey(userId, 'clientGroups', updatedGroups);

    const patch = { clientGroups: updatedGroups };
    const touchedIds = [touchedGroupId];

    if (cleanNextLabel !== cleanTarget) {
      const updatedStudents = studentsRef.current.map((s) =>
        (s.grade || '').trim() === cleanTarget ? { ...s, grade: cleanNextLabel } : s
      );
      updatedStudents.forEach((s, idx) => {
        if (s !== studentsRef.current[idx]) {
          dirtyIdsRef.current.add(s.id);
          touchedIds.push(s.id);
        }
      });
      studentsRef.current = updatedStudents;
      setStudents(updatedStudents);
      saveScopedKey(userId, 'students', updatedStudents);
      patch.students = updatedStudents;
    }

    persistDirtyIds(userId);
    syncToAllBackends(patch, touchedIds);
    showToast(`تم تحديث السعر الافتراضي لفئة "${cleanNextLabel}" بنجاح`, 'success');
  };

  const handleDeleteClientGroup = (groupLabelToRemove) => {
    const userId = activeUserIdRef.current;
    const targetGroups = clientGroupsRef.current.filter((g) => g.label === groupLabelToRemove);
    targetGroups.forEach((g) => {
      if (g.id) {
        deletedIdsRef.current.add(g.id);
        dirtyIdsRef.current.delete(g.id);
      }
    });

    const updatedGroups = clientGroupsRef.current.filter((g) => g.label !== groupLabelToRemove);
    clientGroupsRef.current = updatedGroups;
    setClientGroups(updatedGroups);
    saveScopedKey(userId, 'clientGroups', updatedGroups);

    const updatedStudents = studentsRef.current.map((s) =>
      (s.grade || '').trim() === groupLabelToRemove ? { ...s, grade: 'عام' } : s
    );
    const modifiedStudentIds = updatedStudents
      .filter((s, idx) => s !== studentsRef.current[idx])
      .map((s) => {
        dirtyIdsRef.current.add(s.id);
        return s.id;
      });
    studentsRef.current = updatedStudents;
    setStudents(updatedStudents);
    saveScopedKey(userId, 'students', updatedStudents);

    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ clientGroups: updatedGroups, students: updatedStudents }, modifiedStudentIds);
    showToast(`تم حذف فئة "${groupLabelToRemove}" بنجاح`, 'info');
  };

  const handleDeleteStudent = (id) => {
    const userId = activeUserIdRef.current;
    deletedIdsRef.current.add(id);
    dirtyIdsRef.current.delete(id);
    const updated = studentsRef.current.filter((s) => s.id !== id);
    studentsRef.current = updated;
    setStudents(updated);
    saveScopedKey(userId, 'students', updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ students: updated });
    showToast(`تم حذف ${profileConfig.clientSingular} بنجاح`, 'info');
  };

  // Fast One-Click Client/Student Payment Recording (supports optional custom amount)
  const handleRecordStudentPayment = (student, customAmount = null) => {
    const userId = activeUserIdRef.current;
    const normSelected = normalizeDateString(selectedMonth);
    const alreadyPaid = incomesRef.current.some(
      (inc) =>
        inc.studentId === student.id &&
        inc.status === 'received' &&
        normalizeDateString(inc.date).startsWith(normSelected)
    );
    if (alreadyPaid) {
      showToast(`تم تسجيل سداد اشتراك ${profileConfig.clientSingular} "${student.name}" لهذا الشهر بالفعل.`, 'info');
      return false;
    }

    const paidAmount =
      customAmount !== null && customAmount !== undefined && Number(customAmount) > 0
        ? Number(customAmount)
        : Number(student.monthlyFee) || 0;

    const newIncome = {
      id: createUniqueId('inc'),
      jobId: 'job-online',
      studentId: student.id,
      studentName: student.name,
      title: `اشتراك شهر ${currentMonthName} - ${student.name}`,
      amount: paidAmount,
      category: 'students',
      date: `${selectedMonth}-01`,
      status: 'received',
      isRecurring: false,
      client: student.name,
      notes: `${profileConfig.groupLabel}: ${student.grade}`
    };

    const updated = [newIncome, ...incomesRef.current];
    dirtyIdsRef.current.add(newIncome.id);
    incomesRef.current = updated;
    setIncomes(updated);
    saveScopedKey(userId, 'incomes', updated);
    persistDirtyIds(userId);
    syncToAllBackends({ incomes: updated }, [newIncome.id]);
    return true;
  };

  // Update the actual paid amount for an already-recorded student payment in the active month
  const handleUpdateStudentPaymentAmount = (student, newAmount) => {
    const userId = activeUserIdRef.current;
    const normSelected = normalizeDateString(selectedMonth);
    const parsedAmount = Number(newAmount);
    if (!(parsedAmount > 0)) {
      showToast('يرجى إدخال مبلغ صحيح أكبر من صفر', 'error');
      return false;
    }

    let targetId = null;
    const updated = incomesRef.current.map((inc) => {
      if (
        inc.studentId === student.id &&
        inc.status === 'received' &&
        normalizeDateString(inc.date).startsWith(normSelected)
      ) {
        targetId = inc.id;
        return { ...inc, amount: parsedAmount };
      }
      return inc;
    });

    if (!targetId) return false;

    dirtyIdsRef.current.add(targetId);
    incomesRef.current = updated;
    setIncomes(updated);
    saveScopedKey(userId, 'incomes', updated);
    persistDirtyIds(userId);
    syncToAllBackends({ incomes: updated }, [targetId]);
    showToast(`تم تعديل المبلغ المدفوع لـ "${student.name}" إلى ${parsedAmount.toLocaleString('ar-EG')} ${currency.symbol}`, 'success');
    return true;
  };

  // Job Operations
  const handleSaveJob = (jobData) => {
    const userId = activeUserIdRef.current;
    const prevJobs = jobsRef.current;
    const safeJob = {
      ...jobData,
      id: jobData.id || createUniqueId('job')
    };
    const index = prevJobs.findIndex((j) => j.id === safeJob.id);
    const isNew = index < 0;
    const updatedJobs =
      index >= 0
        ? prevJobs.map((j, idx) => (idx === index ? safeJob : j))
        : [...prevJobs, safeJob];

    jobsRef.current = updatedJobs;
    setJobs(updatedJobs);
    saveScopedKey(userId, 'jobs', updatedJobs);

    // If new job created with default amount > 0, create its initial income record in a single combined sync!
    if (isNew && safeJob.defaultAmount > 0) {
      const today = new Date().toISOString().split('T')[0];
      const incomeDate = today.startsWith(selectedMonth) ? today : `${selectedMonth}-01`;
      const newIncome = {
        id: createUniqueId('inc'),
        title: `${safeJob.title} - ${currentMonthName}`,
        amount: Number(safeJob.defaultAmount),
        category: safeJob.category || 'salary',
        jobId: safeJob.id,
        date: incomeDate,
        status: 'pending',
        client: safeJob.title,
        notes: safeJob.description || 'دخل مسجل لجهة العمل'
      };

      const updatedIncomes = [newIncome, ...incomesRef.current];
      dirtyIdsRef.current.add(newIncome.id);
      incomesRef.current = updatedIncomes;
      setIncomes(updatedIncomes);
      saveScopedKey(userId, 'incomes', updatedIncomes);
      persistDirtyIds(userId);
      syncToAllBackends({ jobs: updatedJobs, incomes: updatedIncomes }, [newIncome.id]);
    } else {
      syncToAllBackends({ jobs: updatedJobs });
    }
  };

  // Withdrawal Operations (سحب المبالغ والمصروفات)
  const handleSaveWithdrawal = (withdrawalData) => {
    const userId = activeUserIdRef.current;
    const safeDate = normalizeDateString(withdrawalData.date) || new Date().toISOString().split('T')[0];
    const safeItem = {
      ...withdrawalData,
      id: withdrawalData.id || createUniqueId('wth'),
      date: safeDate
    };

    // If the withdrawal belongs to another month, switch to it so the user sees it immediately
    if (safeDate.length >= 7) {
      const itemMonth = safeDate.slice(0, 7);
      if (itemMonth !== selectedMonth) {
        setSelectedMonth(itemMonth);
      }
    }

    const prev = withdrawalsRef.current;
    const existingIndex = prev.findIndex((w) => w.id === safeItem.id);
    const updated =
      existingIndex >= 0
        ? prev.map((w, idx) => (idx === existingIndex ? safeItem : w))
        : [safeItem, ...prev];

    deletedIdsRef.current.delete(safeItem.id);
    dirtyIdsRef.current.add(safeItem.id);
    withdrawalsRef.current = updated;
    setWithdrawals(updated);
    saveScopedKey(userId, 'withdrawals', updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ withdrawals: updated }, [safeItem.id]);

    setIsWithdrawalModalOpen(false);
    showToast(
      editingWithdrawal ? 'تم حفظ تعديلات عملية السحب بنجاح' : 'تم تسجيل عملية السحب بنجاح!',
      'success'
    );
  };

  const handleDeleteWithdrawal = (id) => {
    const userId = activeUserIdRef.current;
    deletedIdsRef.current.add(id);
    dirtyIdsRef.current.delete(id);
    const updated = withdrawalsRef.current.filter((w) => w.id !== id);
    withdrawalsRef.current = updated;
    setWithdrawals(updated);
    saveScopedKey(userId, 'withdrawals', updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ withdrawals: updated });
    showToast('تم حذف عملية السحب بنجاح', 'info');
  };

  const handleOpenAddIncomeWithJob = (jobId) => {
    setEditingIncome(null);
    setInitialJobIdForModal(jobId);
    setIsIncomeModalOpen(true);
  };

  // Generic scoped list upsert & delete helpers for Wallets, Transfers, Budgets, Savings Goals, Debts
  const upsertScopedItem = (refObj, setter, storageKey, payloadKey, item, toastMsg) => {
    const userId = activeUserIdRef.current;
    const prev = refObj.current;
    const idx = prev.findIndex((x) => x.id === item.id);
    const updated = idx >= 0 ? prev.map((x, i) => (i === idx ? item : x)) : [item, ...prev];
    deletedIdsRef.current.delete(item.id);
    dirtyIdsRef.current.add(item.id);
    refObj.current = updated;
    setter(updated);
    saveScopedKey(userId, storageKey, updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ [payloadKey]: updated }, [item.id]);
    if (toastMsg) showToast(toastMsg, 'success');
  };

  const deleteScopedItem = (refObj, setter, storageKey, payloadKey, id, toastMsg) => {
    const userId = activeUserIdRef.current;
    deletedIdsRef.current.add(id);
    dirtyIdsRef.current.delete(id);
    const updated = refObj.current.filter((x) => x.id !== id);
    refObj.current = updated;
    setter(updated);
    saveScopedKey(userId, storageKey, updated);
    saveScopedKey(userId, 'deletedIds', Array.from(deletedIdsRef.current).slice(-500));
    persistDirtyIds(userId);
    syncToAllBackends({ [payloadKey]: updated });
    if (toastMsg) showToast(toastMsg, 'info');
  };

  const handleRecordDebtPayment = (debt, amt, walletId, recordInLedger) => {
    const userId = activeUserIdRef.current;
    const total = parseFloat(debt.totalAmount) || 0;
    const newPaid = Math.min(total, (parseFloat(debt.paidAmount) || 0) + amt);
    const updatedDebt = { ...debt, paidAmount: newPaid, status: newPaid >= total ? 'settled' : 'active' };
    const updatedDebts = debtsRef.current.map((d) => (d.id === debt.id ? updatedDebt : d));
    dirtyIdsRef.current.add(debt.id);
    debtsRef.current = updatedDebts;
    setDebts(updatedDebts);
    saveScopedKey(userId, 'debts', updatedDebts);

    const today = new Date().toISOString().split('T')[0];
    const patch = { debts: updatedDebts };

    if (recordInLedger) {
      if (debt.type === 'owed_by_me') {
        const wth = {
          id: createUniqueId('wth'),
          amount: amt,
          reason: 'التزامات وأقساط',
          walletId: walletId || null,
          date: today,
          notes: `سداد: ${debt.title}${debt.personName ? ` (${debt.personName})` : ''}`
        };
        const updatedW = [wth, ...withdrawalsRef.current];
        dirtyIdsRef.current.add(wth.id);
        withdrawalsRef.current = updatedW;
        setWithdrawals(updatedW);
        saveScopedKey(userId, 'withdrawals', updatedW);
        patch.withdrawals = updatedW;
      } else {
        const inc = {
          id: createUniqueId('inc'),
          jobId: jobsRef.current[0]?.id || 'job-company',
          walletId: walletId || null,
          title: `تحصيل: ${debt.title}`,
          amount: amt,
          category: 'other',
          date: today,
          status: 'received',
          isRecurring: false,
          client: debt.personName || '',
          notes: 'تحصيل مستحقات مسجلة'
        };
        const updatedInc = [inc, ...incomesRef.current];
        dirtyIdsRef.current.add(inc.id);
        incomesRef.current = updatedInc;
        setIncomes(updatedInc);
        saveScopedKey(userId, 'incomes', updatedInc);
        patch.incomes = updatedInc;
      }
    }

    persistDirtyIds(userId);
    syncToAllBackends(patch);
    showToast(debt.type === 'owed_by_me' ? 'تم تسجيل السداد وتحديث الالتزام' : 'تم تسجيل التحصيل بنجاح', 'success');
  };

  // Total live balance across all existing wallets (strictly matches WalletsPage calculation)
  const totalWalletsBalance = useMemo(
    () => computeAllWalletsTotal(wallets, incomes, withdrawals, transfers),
    [wallets, incomes, withdrawals, transfers]
  );

  const dueRecurringCount = useMemo(
    () => recurringBills.filter((r) => r.isActive !== false && r.lastPostedMonth !== selectedMonth).length,
    [recurringBills, selectedMonth]
  );

  const postRecurringItems = (itemsToPost) => {
    if (!itemsToPost || itemsToPost.length === 0) return;
    const userId = activeUserIdRef.current;
    let nextIncomes = [...incomesRef.current];
    let nextWithdrawals = [...withdrawalsRef.current];
    const postedIds = new Set();

    itemsToPost.forEach((item) => {
      if (item.lastPostedMonth === selectedMonth) return;
      const dayStr = String(Math.min(28, Math.max(1, parseInt(item.dayOfMonth, 10) || 1))).padStart(2, '0');
      const postDate = `${selectedMonth}-${dayStr}`;

      if (item.type === 'income') {
        const inc = {
          id: createUniqueId('inc'),
          jobId: jobsRef.current[0]?.id || 'job-company',
          walletId: item.walletId || null,
          title: `${item.title} - ${currentMonthName}`,
          amount: parseFloat(item.amount) || 0,
          category: item.categoryOrReason || 'salary',
          date: postDate,
          status: 'received',
          isRecurring: true,
          client: '',
          notes: 'ترحيل تلقائي من الفواتير والالتزامات الدورية'
        };
        nextIncomes = [inc, ...nextIncomes];
        dirtyIdsRef.current.add(inc.id);
      } else {
        const wth = {
          id: createUniqueId('wth'),
          amount: parseFloat(item.amount) || 0,
          reason: item.categoryOrReason || 'التزامات وأقساط',
          walletId: item.walletId || null,
          date: postDate,
          notes: `فاتورة دورية: ${item.title}`
        };
        nextWithdrawals = [wth, ...nextWithdrawals];
        dirtyIdsRef.current.add(wth.id);
      }
      postedIds.add(item.id);
      dirtyIdsRef.current.add(item.id);
    });

    if (postedIds.size === 0) return;

    const nextRecurring = recurringBillsRef.current.map((r) =>
      postedIds.has(r.id) ? { ...r, lastPostedMonth: selectedMonth } : r
    );

    incomesRef.current = nextIncomes;
    withdrawalsRef.current = nextWithdrawals;
    recurringBillsRef.current = nextRecurring;
    setIncomes(nextIncomes);
    setWithdrawals(nextWithdrawals);
    setRecurringBills(nextRecurring);

    saveScopedKey(userId, 'incomes', nextIncomes);
    saveScopedKey(userId, 'withdrawals', nextWithdrawals);
    saveScopedKey(userId, 'recurringBills', nextRecurring);
    persistDirtyIds(userId);
    syncToAllBackends({
      incomes: nextIncomes,
      withdrawals: nextWithdrawals,
      recurringBills: nextRecurring
    });
    showToast(`تم ترحيل ${postedIds.size} معاملة لشهر ${currentMonthName} بنجاح ⚡`, 'success');
  };

  const handleApplySplitBudget = (limitAmount) => {
    const existing = budgetsRef.current.find((b) => b.category === '__overall__');
    const item = {
      id: existing ? existing.id : createUniqueId('bdg'),
      category: '__overall__',
      limit: limitAmount
    };
    upsertScopedItem(budgetsRef, setBudgets, 'budgets', 'budgets', item, `تم اعتماد ${limitAmount.toLocaleString('ar-EG')} ${currency.symbol} كميزانية صرف شهرية`);
  };

  const handleRecordZakatExpense = (zakatAmount) => {
    const userId = activeUserIdRef.current;
    const today = new Date().toISOString().split('T')[0];
    const wth = {
      id: createUniqueId('wth'),
      amount: zakatAmount,
      reason: 'التزامات وأقساط',
      walletId: walletsRef.current[0]?.id || null,
      date: today,
      notes: 'إخراج زكاة المال المستحقة (حاسبة رصيدي)'
    };
    const updated = [wth, ...withdrawalsRef.current];
    dirtyIdsRef.current.add(wth.id);
    withdrawalsRef.current = updated;
    setWithdrawals(updated);
    saveScopedKey(userId, 'withdrawals', updated);
    persistDirtyIds(userId);
    syncToAllBackends({ withdrawals: updated }, [wth.id]);
    showToast('تم تسجيل إخراج الزكاة في سجل المصروفات بنجاح', 'success');
  };

  const handleCreateInstallmentDebt = (totalPayable, monthlyPayment, months) => {
    const item = {
      id: createUniqueId('dbt'),
      type: 'owed_by_me',
      title: `تمويل / قسط شهري (${monthlyPayment.toLocaleString('ar-EG')} × ${months} شهر)`,
      personName: 'جهة التمويل',
      totalAmount: totalPayable,
      paidAmount: 0,
      dueDate: '',
      isInstallment: true,
      notes: `قسط شهري تقريبي: ${monthlyPayment.toLocaleString('ar-EG')} ${currency.symbol}`,
      status: 'active'
    };
    upsertScopedItem(debtsRef, setDebts, 'debts', 'debts', item, 'تمت إضافة خطة الأقساط إلى صفحة الديون والأقساط');
    handleSwitchTab('debts');
  };

  // Logout Handler (Wipes active session & in-memory state cleanly to prevent cross-account leaks)
  const handleLogout = () => {
    setIsAuthModalOpen(false);
    setIsFirebaseModalOpen(false);

    openConfirm({
      title: 'تسجيل الخروج',
      message: 'هل تريد تسجيل الخروج؟ ستتم إعادتك لشاشة تسجيل الدخول.',
      confirmText: 'تسجيل خروج',
      isDanger: false,
      onConfirm: async () => {
        setIsAuthModalOpen(false);
        setIsFirebaseModalOpen(false);
        setIsIncomeModalOpen(false);
        setIsWithdrawalModalOpen(false);
        setIsGoalModalOpen(false);
        setIsExportModalOpen(false);
        setIsStudentModalOpen(false);
        setIsJobModalOpen(false);
        setIsInstallModalOpen(false);

        if (auth) {
          try {
            await signOut(auth);
          } catch (e) {}
        }

        // Archive legacy global keys safely if present, without destroying user data on logout
        archiveAndClearLegacyGlobalDataKeys(activeUserIdRef.current);
        incomesRef.current = [];
        studentsRef.current = [];
        clientGroupsRef.current = [];
        withdrawalsRef.current = [];
        jobsRef.current = UNIVERSAL_PROFILE_CONFIG.defaultJobs;
        walletsRef.current = DEFAULT_WALLETS;
        transfersRef.current = [];
        budgetsRef.current = [];
        savingsGoalsRef.current = [];
        debtsRef.current = [];
        monthlyGoalRef.current = 0;
        deletedIdsRef.current = new Set();
        dirtyIdsRef.current = new Set();
        lastSyncedSignatureRef.current = '';

        setIncomes([]);
        setStudents([]);
        setClientGroups([]);
        setWithdrawals([]);
        setJobs(UNIVERSAL_PROFILE_CONFIG.defaultJobs);
        setWallets(DEFAULT_WALLETS);
        setTransfers([]);
        setBudgets([]);
        setSavingsGoals([]);
        setDebts([]);
        setRecurringBills([]);
        recurringBillsRef.current = [];
        setMonthlyGoal(0);
        setCloudUser(null);
        setCurrentUser(null);
        try {
          localStorage.removeItem('monthly_income_user');
        } catch (e) {}
        showToast('تم تسجيل الخروج بنجاح', 'info');
      }
    });
  };

  // GATE CHECK: If user is not logged in, show AuthScreen only!
  const isAuthenticated = !!currentUser || !!cloudUser;

  if (!isAuthenticated) {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <AuthScreen
          onLoginSuccess={(user, fbUser) => {
            setIsAuthModalOpen(false);
            setIsFirebaseModalOpen(false);
            if (user?.workProfile) {
              workProfileRef.current = user.workProfile;
              setWorkProfile(user.workProfile);
              saveScopedKey(user.email, 'workProfile', user.workProfile);
              if (incomesRef.current.length === 0 && studentsRef.current.length === 0) {
                const profJobs = getProfileConfig(user.workProfile).defaultJobs;
                jobsRef.current = profJobs;
                setJobs(profJobs);
                saveScopedKey(user.email, 'jobs', profJobs);
              }
            }
            if (fbUser) setCloudUser(fbUser);
            setCurrentUser(user);
          }}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          showToast={showToast}
        />
      </>
    );
  }

  return (
    <div className={`min-h-screen lg:h-screen lg:overflow-hidden bg-slate-50 dark:bg-slate-950 fintech-ambient text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200 ${isPrivacyMode ? 'privacy-active' : ''}`}>
      
      {/* Toast Notification Container */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Confirmation Modal Container */}
      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        isDanger={confirmConfig.isDanger}
        onConfirm={confirmConfig.onConfirm}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Responsive Sidebar-Only App Shell (Fixed Right Collapsible Sidebar + Independent Scrollable Content) */}
      <div className="flex-1 flex max-w-[1680px] w-full mx-auto lg:min-h-0 lg:overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSwitchTab={handleSwitchTab}
          totalWalletsBalance={totalWalletsBalance}
          currency={currency}
          profileConfig={profileConfig}
          clientsCount={students.length}
          dueRecurringCount={dueRecurringCount}
          activeDebtsCount={debts.filter((d) => (parseFloat(d.totalAmount) || 0) > (parseFloat(d.paidAmount) || 0)).length}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenAddModal={() => {
            setEditingIncome(null);
            setInitialJobIdForModal('');
            setIsIncomeModalOpen(true);
          }}
          onOpenAddWithdrawal={() => {
            setEditingWithdrawal(null);
            setIsWithdrawalModalOpen(true);
          }}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          isMonthPickerOpen={isMonthPickerOpen}
          setIsMonthPickerOpen={setIsMonthPickerOpen}
          isDesktopCollapsed={isDesktopSidebarCollapsed}
          onToggleDesktopCollapse={handleToggleDesktopSidebar}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          isPrivacyMode={isPrivacyMode}
          onTogglePrivacyMode={handleTogglePrivacyMode}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          currentUser={currentUser}
          cloudUser={cloudUser}
        />

      {/* Independent Scrollable Main Content */}
      <main ref={mainScrollRef} className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto px-3 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-7 pb-24 lg:pb-10 animate-fade-in transition-all duration-300">
        {/* Compact Workspace Bar (Only shown on mobile/tablet OR when desktop right sidebar is closed) */}
        <div className={`items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-200/80 dark:border-slate-800/80 transition-all duration-300 ${isDesktopSidebarCollapsed ? 'flex animate-fade-in' : 'flex lg:hidden'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  handleToggleDesktopSidebar();
                } else {
                  setIsMobileSidebarOpen(true);
                }
              }}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs font-extrabold text-slate-800 dark:text-white hover:border-emerald-500/50 transition active:scale-95"
              title="فتح القائمة الجانبية"
            >
              <PanelRightOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 hidden lg:block" />
              <Menu className="w-4 h-4 text-emerald-600 dark:text-emerald-400 lg:hidden" />
              <span>رصيدي</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsMonthPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition active:scale-95"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              <span>{currentMonthName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'withdrawals') {
                  setEditingWithdrawal(null);
                  setIsWithdrawalModalOpen(true);
                } else {
                  setEditingIncome(null);
                  setInitialJobIdForModal('');
                  setIsIncomeModalOpen(true);
                }
              }}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition active:scale-95 ${
                activeTab === 'withdrawals'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-500'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-500'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{activeTab === 'withdrawals' ? 'سحب' : 'دخل'}</span>
            </button>
          </div>
        </div>
        
        {/* Mobile/Tablet Compact Navigation Strip (Desktop uses Sidebar) */}
        <div className="lg:hidden mb-6 overflow-x-auto pb-1">
          <div className="inline-flex min-w-full sm:min-w-0 p-1.5 bg-slate-200/70 dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-inner gap-1">
            {[
              { id: 'incomes', label: 'الإيرادات والدخل', icon: Wallet, count: currentMonthIncomes.length, activeCls: 'text-emerald-600 dark:text-emerald-400', badgeCls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300' },
              { id: 'withdrawals', label: 'المسحوبات والميزانية', icon: Coins, count: currentMonthWithdrawals.length, activeCls: 'text-rose-600 dark:text-rose-400', badgeCls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300' },
              { id: 'wallets', label: 'المحافظ والأهداف', icon: PiggyBank, count: wallets.length, activeCls: 'text-indigo-600 dark:text-indigo-400', badgeCls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300' },
              ...(profileConfig.enableClients
                ? [{ id: 'clients', label: profileConfig.clientsLabel || 'الاشتراكات', icon: Users, count: students.length, activeCls: 'text-purple-600 dark:text-purple-400', badgeCls: 'bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300' }]
                : []),
              { id: 'debts', label: 'الديون والأقساط', icon: Scale, count: debts.filter((d) => (parseFloat(d.totalAmount) || 0) > (parseFloat(d.paidAmount) || 0)).length, activeCls: 'text-amber-600 dark:text-amber-400', badgeCls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300' },
              { id: 'recurring', label: 'الفواتير الدورية', icon: Repeat, count: dueRecurringCount > 0 ? dueRecurringCount : null, activeCls: 'text-teal-600 dark:text-teal-400', badgeCls: 'bg-teal-100 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300' },
              { id: 'tools', label: 'الحاسبات الذكية', icon: Calculator, count: null, activeCls: 'text-violet-600 dark:text-violet-400', badgeCls: '' },
              { id: 'analytics', label: 'التقارير السنوية', icon: BarChart3, count: null, activeCls: 'text-blue-600 dark:text-blue-400', badgeCls: '' }
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
                    isActive
                      ? `bg-white dark:bg-slate-800 ${tab.activeCls} shadow-md shadow-slate-900/5 ring-1 ring-slate-900/5`
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive ? tab.badgeCls : 'bg-slate-300/60 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Helpful Notice if Selected Month is Empty While Other Months Have Data */}
        {currentMonthIncomes.length === 0 &&
          currentMonthWithdrawals.length === 0 &&
          latestDataMonth &&
          latestDataMonth !== selectedMonth && (
            <div className="mb-6 rounded-2xl border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/30 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  لا توجد سجلات في شهر <strong>{currentMonthName}</strong> — لديك{' '}
                  <strong>{incomes.length + withdrawals.length}</strong> سجل محفوظ في شهور أخرى (أحدثها:{' '}
                  <strong dir="ltr">{latestDataMonth}</strong>).
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMonth(latestDataMonth)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition active:scale-95 shrink-0"
              >
                عرض شهر {latestDataMonth}
              </button>
            </div>
          )}

        <div key={activeTab} className="page-enter">
        {activeTab === 'incomes' ? (
          <>
            {/* Financial Health Score & Quick Services Bar */}
            <FinancialHealthHero
              receivedTotal={receivedTotal}
              totalWithdrawn={totalWithdrawn}
              monthlyGoal={monthlyGoal}
              budgets={budgets}
              withdrawals={currentMonthWithdrawals}
              savingsGoals={savingsGoals}
              debts={debts}
              dueRecurringCount={dueRecurringCount}
              clientsCount={students.length}
              profileConfig={profileConfig}
              onNavigateTab={handleSwitchTab}
            />

            {/* KPI Stats Cards */}
            <StatsCards
              receivedTotal={receivedTotal}
              pendingTotal={pendingTotal}
              overallTotal={overallTotal}
              totalWithdrawn={totalWithdrawn}
              netRemaining={netRemaining}
              withdrawalsCount={currentMonthWithdrawals.length}
              onOpenWithdrawalModal={() => {
                setEditingWithdrawal(null);
                setIsWithdrawalModalOpen(true);
              }}
              onSwitchToWithdrawals={() => handleSwitchTab('withdrawals')}
              monthlyGoal={monthlyGoal}
              onOpenGoalModal={() => setIsGoalModalOpen(true)}
              currency={currency}
              categoryBreakdown={categoryBreakdown}
              itemCount={itemCount}
              profileConfig={profileConfig}
            />

            {/* Specialized Income Sources Cards */}
            <JobsSummaryCards
              jobs={jobs}
              currentMonthIncomes={currentMonthIncomes}
              students={students}
              profileConfig={profileConfig}
              currency={currency}
              onOpenAddJob={() => {
                setEditingJob(null);
                setIsJobModalOpen(true);
              }}
              onEditJob={(job) => {
                setEditingJob(job);
                setIsJobModalOpen(true);
              }}
              onOpenStudentsModal={() => handleSwitchTab('clients')}
              onOpenAddIncomeWithJob={handleOpenAddIncomeWithJob}
            />

            {/* Smart Financial Insights & Proactive Alerts */}
            <SmartInsights
              receivedTotal={receivedTotal}
              overallTotal={overallTotal}
              incomes={currentMonthIncomes}
              withdrawals={currentMonthWithdrawals}
              budgets={budgets}
              debts={debts}
              currency={currency}
              categoryBreakdown={categoryBreakdown}
            />

            {/* Charts Section */}
            <IncomeCharts
              currentMonthIncomes={currentMonthIncomes}
              monthlyTrendData={monthlyTrendData}
              currency={currency}
              categoryBreakdown={categoryBreakdown}
            />

            {/* Detailed Incomes Table */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {profileConfig.kpi?.tableTitle || 'سجل مدفوعات وإيرادات'} ({currentMonthName})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {profileConfig.sourcesSubtitle}
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                انقر على علامة الحالة لفتح نافذة التغيير بين (مستلم / معلق)
              </span>
            </div>

            <IncomeTable
              incomes={currentMonthIncomes}
              jobs={jobs}
              wallets={wallets}
              profileConfig={profileConfig}
              currency={currency}
              onEditIncome={(income) => {
                setEditingIncome(income);
                setIsIncomeModalOpen(true);
              }}
              onDeleteIncome={handleDeleteIncome}
              onToggleStatus={handleToggleStatus}
              onOpenAddModal={() => {
                setEditingIncome(null);
                setIsIncomeModalOpen(true);
              }}
            />
          </>
        ) : activeTab === 'withdrawals' ? (
          /* Dedicated Withdrawals & Monthly Budgets Page */
          <WithdrawalsPage
            withdrawals={currentMonthWithdrawals}
            budgets={budgets}
            onSaveBudget={(item) => upsertScopedItem(budgetsRef, setBudgets, 'budgets', 'budgets', item, 'تم حفظ حد الميزانية بنجاح')}
            onDeleteBudget={(id) => deleteScopedItem(budgetsRef, setBudgets, 'budgets', 'budgets', id, 'تم حذف بند الميزانية')}
            receivedTotal={receivedTotal}
            netRemaining={netRemaining}
            currentMonthName={currentMonthName}
            selectedMonth={selectedMonth}
            currency={currency}
            onOpenAddWithdrawal={() => {
              setEditingWithdrawal(null);
              setIsWithdrawalModalOpen(true);
            }}
            onEditWithdrawal={(item) => {
              setEditingWithdrawal(item);
              setIsWithdrawalModalOpen(true);
            }}
            onDeleteWithdrawal={handleDeleteWithdrawal}
            onSwitchToIncomes={() => handleSwitchTab('incomes')}
            openConfirm={openConfirm}
            showToast={showToast}
          />
        ) : activeTab === 'wallets' ? (
          <WalletsPage
            wallets={wallets}
            transfers={transfers}
            savingsGoals={savingsGoals}
            incomes={incomes}
            withdrawals={withdrawals}
            currency={currency}
            onSaveWallet={(item) => upsertScopedItem(walletsRef, setWallets, 'wallets', 'wallets', item, 'تم حفظ المحفظة بنجاح')}
            onDeleteWallet={(id) => deleteScopedItem(walletsRef, setWallets, 'wallets', 'wallets', id, 'تم حذف المحفظة')}
            onSaveTransfer={(item) => upsertScopedItem(transfersRef, setTransfers, 'transfers', 'transfers', item, 'تم تنفيذ التحويل بين المحافظ بنجاح')}
            onDeleteTransfer={(id) => deleteScopedItem(transfersRef, setTransfers, 'transfers', 'transfers', id, 'تم حذف التحويل')}
            onSaveGoalItem={(item) => upsertScopedItem(savingsGoalsRef, setSavingsGoals, 'savingsGoals', 'savingsGoals', item, 'تم تحديث هدف الادخار بنجاح')}
            onDeleteGoalItem={(id) => deleteScopedItem(savingsGoalsRef, setSavingsGoals, 'savingsGoals', 'savingsGoals', id, 'تم حذف هدف الادخار')}
            openConfirm={openConfirm}
            showToast={showToast}
          />
        ) : activeTab === 'clients' ? (
          <ClientsPage
            students={students}
            clientGroups={clientGroups}
            currentMonthIncomes={currentMonthIncomes}
            selectedMonth={selectedMonth}
            currentMonthName={currentMonthName}
            profileConfig={profileConfig}
            currency={currency}
            onOpenAddStudent={(groupName = '') => {
              setEditingStudent(null);
              setInitialGroupForStudentModal(typeof groupName === 'string' ? groupName : '');
              setIsStudentModalOpen(true);
            }}
            onEditStudent={(std) => {
              setEditingStudent(std);
              setInitialGroupForStudentModal('');
              setIsStudentModalOpen(true);
            }}
            onDeleteStudent={handleDeleteStudent}
            onRecordStudentPayment={handleRecordStudentPayment}
            onUpdateStudentPayment={handleUpdateStudentPaymentAmount}
            onAddClientGroup={handleAddClientGroup}
            onUpdateClientGroup={handleUpdateClientGroup}
            onDeleteClientGroup={handleDeleteClientGroup}
            openConfirm={openConfirm}
            showToast={showToast}
          />
        ) : activeTab === 'debts' ? (
          <DebtsPage
            debts={debts}
            wallets={wallets}
            currency={currency}
            onSaveDebt={(item) => upsertScopedItem(debtsRef, setDebts, 'debts', 'debts', item, 'تم حفظ القسط / الالتزام بنجاح')}
            onDeleteDebt={(id) => deleteScopedItem(debtsRef, setDebts, 'debts', 'debts', id, 'تم حذف الالتزام')}
            onRecordDebtPayment={handleRecordDebtPayment}
            openConfirm={openConfirm}
            showToast={showToast}
          />
        ) : activeTab === 'recurring' ? (
          <RecurringPage
            recurringBills={recurringBills}
            wallets={wallets}
            selectedMonth={selectedMonth}
            currentMonthName={currentMonthName}
            currency={currency}
            onSaveRecurring={(item) => upsertScopedItem(recurringBillsRef, setRecurringBills, 'recurringBills', 'recurringBills', item, 'تم حفظ البند الدوري بنجاح')}
            onDeleteRecurring={(id) => deleteScopedItem(recurringBillsRef, setRecurringBills, 'recurringBills', 'recurringBills', id, 'تم حذف البند الدوري')}
            onPostRecurringItem={(item) => postRecurringItems([item])}
            onPostAllDueRecurring={() =>
              postRecurringItems(recurringBillsRef.current.filter((r) => r.isActive !== false && r.lastPostedMonth !== selectedMonth))
            }
            openConfirm={openConfirm}
            showToast={showToast}
          />
        ) : activeTab === 'tools' ? (
          <ToolsPage
            receivedTotal={receivedTotal}
            totalWalletsBalance={totalWalletsBalance}
            currency={currency}
            onApplySplitBudget={handleApplySplitBudget}
            onRecordZakatExpense={handleRecordZakatExpense}
            onCreateInstallmentDebt={handleCreateInstallmentDebt}
            showToast={showToast}
          />
        ) : (
          <AnalyticsPage
            incomes={incomes}
            withdrawals={withdrawals}
            wallets={wallets}
            selectedMonth={selectedMonth}
            currency={currency}
            userName={currentUser?.name || cloudUser?.email || 'المستخدم'}
          />
        )}
        </div>

      {/* Footer inside scrollable content so Navbar and Left Sidebar stay cleanly fixed */}
      <footer className="mt-10 border-t border-slate-200 dark:border-slate-800/80 pt-6 pb-2 text-center text-xs text-slate-500 space-y-1.5">
        <p>تطبيق رصيدي للإدارة المالية الشاملة — الدخل، المحافظ، الميزانيات، الأهداف، والعملاء</p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          تم التطوير بواسطة{' '}
          <span className="font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
            Eng/Galal Elaasar
          </span>
        </p>
      </footer>

      </main>
      </div>

      {/* Mobile Bottom Navigation Dock */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-2xl">
        {[
          { id: 'incomes', label: 'الرئيسية', icon: Wallet },
          { id: 'withdrawals', label: 'الميزانية', icon: Coins },
          { id: 'wallets', label: 'المحافظ', icon: PiggyBank },
          { id: 'tools', label: 'الخدمات', icon: Calculator },
          { id: 'analytics', label: 'التقارير', icon: BarChart3 }
        ].map((nav) => {
          const IconComp = nav.icon;
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => handleSwitchTab(nav.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition ${
                active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <IconComp className={`w-4 h-4 ${active ? 'scale-110' : ''}`} />
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Dialogs */}
      <IncomeModal
        isOpen={isIncomeModalOpen}
        onClose={() => setIsIncomeModalOpen(false)}
        onSave={handleSaveIncome}
        editingIncome={editingIncome}
        defaultDate={
          new Date().toISOString().split('T')[0].startsWith(selectedMonth)
            ? new Date().toISOString().split('T')[0]
            : `${selectedMonth}-01`
        }
        currency={currency}
        jobs={jobs}
        students={students}
        wallets={wallets}
        profileConfig={profileConfig}
        initialJobId={initialJobIdForModal}
        onOpenAddStudent={() => {
          setEditingStudent(null);
          setInitialGroupForStudentModal('');
          setIsStudentModalOpen(true);
        }}
      />

      <WithdrawalModal
        isOpen={isWithdrawalModalOpen}
        onClose={() => setIsWithdrawalModalOpen(false)}
        onSaveWithdrawal={handleSaveWithdrawal}
        editingWithdrawal={editingWithdrawal}
        defaultDate={`${selectedMonth}-01`}
        wallets={wallets}
        currency={currency}
        showToast={showToast}
      />

      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSaveStudent={handleSaveStudent}
        editingStudent={editingStudent}
        initialGroup={initialGroupForStudentModal}
        students={students}
        clientGroups={clientGroups}
        profileConfig={profileConfig}
        currency={currency}
        showToast={showToast}
      />

      <JobModal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
        onSaveJob={handleSaveJob}
        editingJob={editingJob}
        profileConfig={profileConfig}
        currency={currency}
        showToast={showToast}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        cloudUser={cloudUser}
        isSyncing={isSyncing}
        onManualPushToCloud={handleManualPushToCloud}
        onManualPullFromCloud={handleManualPullFromCloud}
        onOpenCloudLogin={() => {
          setIsAuthModalOpen(false);
          setIsFirebaseModalOpen(true);
        }}
        incomesCount={incomes.length}
        studentsCount={students.length}
        withdrawalsCount={withdrawals.length}
        onLogout={handleLogout}
      />

      <FirebaseModal
        isOpen={isFirebaseModalOpen}
        onClose={() => setIsFirebaseModalOpen(false)}
        cloudUser={cloudUser}
        setCloudUser={setCloudUser}
        onSyncToCloud={handleManualPushToCloud}
        isSyncing={isSyncing}
        showToast={showToast}
      />

      <GoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        currentGoal={monthlyGoal}
        onSaveGoal={(goal) => {
          const userId = activeUserIdRef.current;
          monthlyGoalRef.current = goal;
          setMonthlyGoal(goal);
          saveScopedKey(userId, 'goal', String(goal));
          syncToAllBackends({ monthlyGoal: goal });
          showToast('تم حفظ وتحديث الهدف الشهري!', 'success');
        }}
        currency={currency}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        incomes={incomes}
        students={students}
        withdrawals={withdrawals}
        jobs={jobs}
        wallets={wallets}
        transfers={transfers}
        budgets={budgets}
        savingsGoals={savingsGoals}
        debts={debts}
        recurringBills={recurringBills}
        monthlyGoal={monthlyGoal}
        onImportData={(data) => {
          const userId = activeUserIdRef.current;
          if (Array.isArray(data)) {
            incomesRef.current = data;
            setIncomes(data);
            saveScopedKey(userId, 'incomes', data);
            syncToAllBackends({ incomes: data });
          } else if (data && typeof data === 'object') {
            if (Array.isArray(data.incomes)) {
              incomesRef.current = data.incomes;
              setIncomes(data.incomes);
              saveScopedKey(userId, 'incomes', data.incomes);
            }
            if (Array.isArray(data.students)) {
              studentsRef.current = data.students;
              setStudents(data.students);
              saveScopedKey(userId, 'students', data.students);
            }
            if (Array.isArray(data.withdrawals)) {
              withdrawalsRef.current = data.withdrawals;
              setWithdrawals(data.withdrawals);
              saveScopedKey(userId, 'withdrawals', data.withdrawals);
            }
            if (Array.isArray(data.jobs) && data.jobs.length > 0) {
              jobsRef.current = data.jobs;
              setJobs(data.jobs);
              saveScopedKey(userId, 'jobs', data.jobs);
            }
            if (Array.isArray(data.wallets) && data.wallets.length > 0) {
              walletsRef.current = data.wallets;
              setWallets(data.wallets);
              saveScopedKey(userId, 'wallets', data.wallets);
            }
            if (Array.isArray(data.transfers)) {
              transfersRef.current = data.transfers;
              setTransfers(data.transfers);
              saveScopedKey(userId, 'transfers', data.transfers);
            }
            if (Array.isArray(data.budgets)) {
              budgetsRef.current = data.budgets;
              setBudgets(data.budgets);
              saveScopedKey(userId, 'budgets', data.budgets);
            }
            if (Array.isArray(data.savingsGoals)) {
              savingsGoalsRef.current = data.savingsGoals;
              setSavingsGoals(data.savingsGoals);
              saveScopedKey(userId, 'savingsGoals', data.savingsGoals);
            }
            if (Array.isArray(data.debts)) {
              debtsRef.current = data.debts;
              setDebts(data.debts);
              saveScopedKey(userId, 'debts', data.debts);
            }
            if (Array.isArray(data.recurringBills)) {
              recurringBillsRef.current = data.recurringBills;
              setRecurringBills(data.recurringBills);
              saveScopedKey(userId, 'recurringBills', data.recurringBills);
            }
            if (data.monthlyGoal) {
              monthlyGoalRef.current = data.monthlyGoal;
              setMonthlyGoal(data.monthlyGoal);
              saveScopedKey(userId, 'goal', String(data.monthlyGoal));
            }
            syncToAllBackends({
              incomes: data.incomes || incomesRef.current,
              students: data.students || studentsRef.current,
              withdrawals: data.withdrawals || withdrawalsRef.current,
              jobs: data.jobs || jobsRef.current,
              wallets: data.wallets || walletsRef.current,
              transfers: data.transfers || transfersRef.current,
              budgets: data.budgets || budgetsRef.current,
              savingsGoals: data.savingsGoals || savingsGoalsRef.current,
              debts: data.debts || debtsRef.current,
              recurringBills: data.recurringBills || recurringBillsRef.current,
              monthlyGoal: data.monthlyGoal || monthlyGoalRef.current
            });
          }
        }}
        onResetToSample={() => {
          const userId = activeUserIdRef.current;
          incomesRef.current = [];
          studentsRef.current = [];
          clientGroupsRef.current = [];
          withdrawalsRef.current = [];
          walletsRef.current = DEFAULT_WALLETS;
          transfersRef.current = [];
          budgetsRef.current = [];
          savingsGoalsRef.current = [];
          debtsRef.current = [];
          recurringBillsRef.current = [];
          monthlyGoalRef.current = 0;
          setIncomes([]);
          setStudents([]);
          setClientGroups([]);
          setWithdrawals([]);
          setWallets(DEFAULT_WALLETS);
          setTransfers([]);
          setBudgets([]);
          setSavingsGoals([]);
          setDebts([]);
          setRecurringBills([]);
          setMonthlyGoal(0);
          saveScopedKey(userId, 'incomes', []);
          saveScopedKey(userId, 'students', []);
          saveScopedKey(userId, 'clientGroups', []);
          saveScopedKey(userId, 'withdrawals', []);
          saveScopedKey(userId, 'wallets', DEFAULT_WALLETS);
          saveScopedKey(userId, 'transfers', []);
          saveScopedKey(userId, 'budgets', []);
          saveScopedKey(userId, 'savingsGoals', []);
          saveScopedKey(userId, 'debts', []);
          saveScopedKey(userId, 'recurringBills', []);
          saveScopedKey(userId, 'goal', '0');
          syncToAllBackends({ incomes: [], students: [], clientGroups: [], withdrawals: [], wallets: DEFAULT_WALLETS, transfers: [], budgets: [], savingsGoals: [], debts: [], recurringBills: [], monthlyGoal: 0 });
          showToast('تم مسح وتصفير كافة البيانات بنجاح', 'info');
        }}
        currency={currency}
        showToast={showToast}
        openConfirm={openConfirm}
      />

      <InstallPwaModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        canInstallPrompt={!!deferredPrompt}
        onTriggerInstall={handleTriggerInstall}
        isInstalled={isAppInstalled}
      />

    </div>
  );
}
