import React, { useState, useEffect, useMemo, useRef } from 'react';
import Navbar from './components/Navbar';
import StatsCards from './components/StatsCards';
import JobsSummaryCards from './components/JobsSummaryCards';
import IncomeCharts from './components/IncomeCharts';
import IncomeTable from './components/IncomeTable';
import IncomeModal from './components/IncomeModal';
import WithdrawalModal from './components/WithdrawalModal';
import WithdrawalsList from './components/WithdrawalsList';
import WithdrawalsPage from './components/WithdrawalsPage';
import { Wallet, Coins, Plus, Calendar, KeyRound } from 'lucide-react';
import ModalWrapper from './components/ModalWrapper';
import GoalModal from './components/GoalModal';
import ExportModal from './components/ExportModal';
import SmartInsights from './components/SmartInsights';
import StudentsManagerModal from './components/StudentsManagerModal';
import StudentModal from './components/StudentModal';
import JobModal from './components/JobModal';
import AuthModal from './components/AuthModal';
import FirebaseModal from './components/FirebaseModal';
import AuthScreen from './components/AuthScreen';
import Toast from './components/Toast';
import ConfirmModal from './components/ConfirmModal';
import InstallPwaModal from './components/InstallPwaModal';
import {
  supabase,
  fetchUserDataFromSupabase,
  syncUserDataToSupabase,
  subscribeToSupabaseUserData,
  normalizeUserId
} from './supabase';
import {
  INITIAL_DATA,
  DEFAULT_JOBS,
  INITIAL_STUDENTS,
  DEFAULT_CURRENCY,
  CURRENCIES,
  CATEGORIES,
  ARABIC_MONTHS,
  normalizeDateString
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
          monthlyGoal: legacyGoalRaw !== null && !isNaN(parseFloat(legacyGoalRaw)) ? parseFloat(legacyGoalRaw) : 35000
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
  if (!userId) {
    return {
      incomes: [],
      students: [],
      withdrawals: [],
      jobs: DEFAULT_JOBS,
      monthlyGoal: 35000,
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
        const legacyJobs = safeParseArray(localStorage.getItem('monthly_income_jobs'), DEFAULT_JOBS);
        const legacyGoalRaw = localStorage.getItem('monthly_income_goal');
        const legacyGoal = legacyGoalRaw !== null && !isNaN(parseFloat(legacyGoalRaw)) ? parseFloat(legacyGoalRaw) : 35000;

        localStorage.setItem(getScopedKey(userId, 'incomes'), JSON.stringify(legacyIncomes));
        localStorage.setItem(getScopedKey(userId, 'students'), JSON.stringify(legacyStudents));
        localStorage.setItem(getScopedKey(userId, 'withdrawals'), JSON.stringify(legacyWithdrawals));
        localStorage.setItem(getScopedKey(userId, 'jobs'), JSON.stringify(legacyJobs.length > 0 ? legacyJobs : DEFAULT_JOBS));
        localStorage.setItem(getScopedKey(userId, 'goal'), String(legacyGoal));
        archiveAndClearLegacyGlobalDataKeys(savedUserEmail);
        migratedFromLegacy = true;
      } else {
        // Archive before clearing so legacy data is never lost permanently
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
  const withdrawals = safeParseArray(localStorage.getItem(getScopedKey(userId, 'withdrawals')), []);
  const parsedJobs = safeParseArray(localStorage.getItem(getScopedKey(userId, 'jobs')), DEFAULT_JOBS);
  const jobs = parsedJobs.length > 0 ? parsedJobs : DEFAULT_JOBS;
  const savedGoalRaw = localStorage.getItem(getScopedKey(userId, 'goal'));
  const monthlyGoal = savedGoalRaw !== null && !isNaN(parseFloat(savedGoalRaw)) ? parseFloat(savedGoalRaw) : 35000;
  const deletedArr = safeParseArray(localStorage.getItem(getScopedKey(userId, 'deletedIds')), []);
  const dirtyArr = safeParseArray(localStorage.getItem(getScopedKey(userId, 'dirtyIds')), []);

  return {
    incomes,
    students,
    withdrawals,
    jobs,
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
// - Remote items (Supabase + Firestore fallback) and local items missing from remote are both preserved.
// - Dirty local edits take precedence over remote versions.
const mergeInitialLists = (supabaseArr = [], firestoreArr = [], localArr = [], dirtyIds = new Set(), deletedIds = new Set()) => {
  const map = new Map();
  (firestoreArr || []).forEach((item) => {
    if (item && item.id && !deletedIds.has(item.id) && !LEGACY_DUMMY_INCOME_IDS.has(item.id) && !LEGACY_DUMMY_STUDENT_IDS.has(item.id)) {
      map.set(item.id, item);
    }
  });
  (supabaseArr || []).forEach((item) => {
    if (item && item.id && !deletedIds.has(item.id)) {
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
      withdrawals: data.withdrawals || [],
      jobs: data.jobs || [],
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
    if (isLocalOnlyUser) return '';
    return normalizeUserId(activeUserId);
  }, [activeUserId, isLocalOnlyUser]);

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

  // Central multi-backend synchronization dispatcher
  const syncToAllBackends = async (dataPayload, touchedIds = []) => {
    const syncId = cloudSyncIdRef.current;
    const userId = activeUserIdRef.current;
    if (!syncId) return; // Local-only or unauthenticated accounts never sync to cloud

    const emailToSave = cloudUser?.email || currentUser?.email || syncId;

    // 1. Primary: Supabase Realtime (strictly scoped to syncId)
    try {
      await syncUserDataToSupabase(syncId, dataPayload, emailToSave);
      touchedIds.forEach((id) => dirtyIdsRef.current.delete(id));
      persistDirtyIds(userId);
      lastSyncedSignatureRef.current = computeSyncSignature({
        incomes: dataPayload.incomes !== undefined ? dataPayload.incomes : incomesRef.current,
        students: dataPayload.students !== undefined ? dataPayload.students : studentsRef.current,
        withdrawals: dataPayload.withdrawals !== undefined ? dataPayload.withdrawals : withdrawalsRef.current,
        jobs: dataPayload.jobs !== undefined ? dataPayload.jobs : jobsRef.current,
        monthlyGoal: dataPayload.monthlyGoal !== undefined ? dataPayload.monthlyGoal : monthlyGoalRef.current
      });
    } catch (err) {
      console.warn('Supabase sync error:', err);
    }
  };

  // 4. User-Scoped Data States (initialized strictly for activeUserId)
  const initialScopedData = useMemo(() => loadScopedUserData(activeUserId), []);

  const [incomes, setIncomes] = useState(() => initialScopedData.incomes);
  const [jobs, setJobs] = useState(() => initialScopedData.jobs);
  const [students, setStudents] = useState(() => initialScopedData.students);
  const [withdrawals, setWithdrawals] = useState(() => initialScopedData.withdrawals);
  const [monthlyGoal, setMonthlyGoal] = useState(() => initialScopedData.monthlyGoal);

  deletedIdsRef.current = initialScopedData.deletedIds;
  dirtyIdsRef.current = initialScopedData.dirtyIds;

  const incomesRef = useRef(incomes);
  incomesRef.current = incomes;
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;
  const studentsRef = useRef(students);
  studentsRef.current = students;
  const withdrawalsRef = useRef(withdrawals);
  withdrawalsRef.current = withdrawals;
  const monthlyGoalRef = useRef(monthlyGoal);
  monthlyGoalRef.current = monthlyGoal;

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

  // 9. Fixed Currency: Egyptian Pound (ج.م)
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

  // Active Navigation Tab: 'incomes' | 'withdrawals'
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem('monthly_income_active_tab') || 'incomes';
    } catch {
      return 'incomes';
    }
  });

  const handleSwitchTab = (tab) => {
    setActiveTab(tab);
    try {
      localStorage.setItem('monthly_income_active_tab', tab);
    } catch {}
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
  const [isRecoveryModalOpen, setIsRecoveryModalOpen] = useState(false);
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [isStudentsModalOpen, setIsStudentsModalOpen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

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

  // Lock background body scroll whenever any modal/popup is open
  const isAnyModalOpen =
    isIncomeModalOpen ||
    isWithdrawalModalOpen ||
    confirmConfig.isOpen ||
    isGoalModalOpen ||
    isExportModalOpen ||
    isAuthModalOpen ||
    isFirebaseModalOpen ||
    isRecoveryModalOpen ||
    isStudentsModalOpen ||
    isStudentModalOpen ||
    isJobModalOpen ||
    isInstallModalOpen;

  useEffect(() => {
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isAnyModalOpen]);

  // Check Supabase Auth session & keep currentUser strictly aligned with verified Supabase user
  useEffect(() => {
    let isMounted = true;

    const applySupabaseSession = (session, eventName = '') => {
      const user = session?.user || null;
      setCloudUser(user);

      if (session?.access_token && supabase?.realtime?.setAuth) {
        try {
          supabase.realtime.setAuth(session.access_token);
        } catch (e) {}
      }

      if (eventName === 'PASSWORD_RECOVERY') {
        setIsRecoveryModalOpen(true);
      }

      if (user) {
        const resolvedEmail = (user.email || '').toLowerCase().trim();
        const meta = user.user_metadata || {};
        const resolvedName =
          meta.full_name || meta.name || resolvedEmail.split('@')[0] || 'مستخدم';
        setCurrentUser((prev) => {
          if (
            prev &&
            !prev.isLocalOnly &&
            (prev.email || '').toLowerCase().trim() === resolvedEmail
          ) {
            const aligned = { ...prev, uid: user.id, isCloud: true, isLocalOnly: false };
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
            uid: user.id,
            isCloud: true,
            isLocalOnly: false
          };
          try {
            localStorage.setItem('monthly_income_user', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      } else {
        // If Supabase reports signed out while a cloud session was cached, force re-authentication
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
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      applySupabaseSession(data?.session || null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      applySupabaseSession(session || null, event);
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const [isInitialCloudLoaded, setIsInitialCloudLoaded] = useState(false);

  // 1. Account-Isolated Data Loading + Automatic Supabase Sync & Filtered Realtime
  useEffect(() => {
    let isMounted = true;
    const userId = activeUserId;
    const syncId = cloudSyncId;

    // Gate: If no user is logged in, immediately clear in-memory data and do ZERO cloud fetching
    if (!userId) {
      incomesRef.current = [];
      studentsRef.current = [];
      withdrawalsRef.current = [];
      jobsRef.current = DEFAULT_JOBS;
      monthlyGoalRef.current = 35000;
      deletedIdsRef.current = new Set();
      dirtyIdsRef.current = new Set();
      lastSyncedSignatureRef.current = '';

      setIncomes([]);
      setStudents([]);
      setWithdrawals([]);
      setJobs(DEFAULT_JOBS);
      setMonthlyGoal(35000);
      setIsSyncing(false);
      setIsInitialCloudLoaded(false);
      return;
    }

    // Load strictly this account's scoped localStorage immediately (prevents cross-account leaks)
    const scopedData = loadScopedUserData(userId);
    incomesRef.current = scopedData.incomes;
    studentsRef.current = scopedData.students;
    withdrawalsRef.current = scopedData.withdrawals;
    jobsRef.current = scopedData.jobs;
    monthlyGoalRef.current = scopedData.monthlyGoal;
    deletedIdsRef.current = scopedData.deletedIds;
    dirtyIdsRef.current = scopedData.dirtyIds;
    lastSyncedSignatureRef.current = '';

    setIncomes(scopedData.incomes);
    setStudents(scopedData.students);
    setWithdrawals(scopedData.withdrawals);
    setJobs(scopedData.jobs);
    setMonthlyGoal(scopedData.monthlyGoal);

    // Local-only mode stays strictly on-device (never syncs to/from Supabase)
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

        const remoteData = await fetchUserDataFromSupabase(syncId);
        if (!isMounted || activeUserIdRef.current !== userId) return;
        const firestoreData = null;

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

        const hasLocalData = localIncomes.length > 0 || localStudents.length > 0 || localWithdrawals.length > 0;
        const hasSupabaseRecords = Boolean(
          remoteData && (
            (Array.isArray(remoteData.incomes) && remoteData.incomes.length > 0) ||
            (Array.isArray(remoteData.students) && remoteData.students.length > 0) ||
            (Array.isArray(remoteData.withdrawals) && remoteData.withdrawals.length > 0)
          )
        );
        const hasFirestoreRecords = Boolean(
          firestoreData && (
            (Array.isArray(firestoreData.incomes) && firestoreData.incomes.length > 0) ||
            (Array.isArray(firestoreData.students) && firestoreData.students.length > 0) ||
            (Array.isArray(firestoreData.withdrawals) && firestoreData.withdrawals.length > 0)
          )
        );

        if (hasSupabaseRecords || hasFirestoreRecords || hasLocalData) {
          const delSet = deletedIdsRef.current;
          const dirtySet = dirtyIdsRef.current;

          const nextIncomes = mergeInitialLists(remoteData?.incomes, firestoreData?.incomes, localIncomes, dirtySet, delSet);
          const nextStudents = mergeInitialLists(remoteData?.students, firestoreData?.students, localStudents, dirtySet, delSet);
          const nextWithdrawals = mergeInitialLists(remoteData?.withdrawals, firestoreData?.withdrawals, localWithdrawals, dirtySet, delSet);
          const nextJobs =
            (remoteData?.jobs && remoteData.jobs.length > 0)
              ? remoteData.jobs
              : (firestoreData?.jobs && firestoreData.jobs.length > 0)
                ? firestoreData.jobs
                : localJobs;
          const nextGoal = remoteData?.monthlyGoal || firestoreData?.monthlyGoal || localGoal;

          incomesRef.current = nextIncomes;
          studentsRef.current = nextStudents;
          withdrawalsRef.current = nextWithdrawals;
          jobsRef.current = nextJobs;
          monthlyGoalRef.current = nextGoal;

          setIncomes(nextIncomes);
          setStudents(nextStudents);
          setWithdrawals(nextWithdrawals);
          setJobs(nextJobs);
          setMonthlyGoal(nextGoal);

          saveScopedKey(userId, 'incomes', nextIncomes);
          saveScopedKey(userId, 'students', nextStudents);
          saveScopedKey(userId, 'withdrawals', nextWithdrawals);
          saveScopedKey(userId, 'jobs', nextJobs);
          saveScopedKey(userId, 'goal', String(nextGoal));

          const mergedSig = computeSyncSignature({
            incomes: nextIncomes,
            students: nextStudents,
            withdrawals: nextWithdrawals,
            jobs: nextJobs,
            monthlyGoal: nextGoal
          });
          lastSyncedSignatureRef.current = mergedSig;

          const supaSig = remoteData ? computeSyncSignature({
            incomes: remoteData.incomes || [],
            students: remoteData.students || [],
            withdrawals: remoteData.withdrawals || [],
            jobs: (remoteData.jobs && remoteData.jobs.length > 0) ? remoteData.jobs : localJobs,
            monthlyGoal: remoteData.monthlyGoal || localGoal
          }) : '';

          // Push back to Supabase if dirty, recovered from Firestore/legacy, or Supabase was missing merged records
          if (dirtySet.size > 0 || !hasSupabaseRecords || mergedSig !== supaSig) {
            await syncUserDataToSupabase(syncId, {
              incomes: nextIncomes,
              students: nextStudents,
              withdrawals: nextWithdrawals,
              jobs: nextJobs,
              monthlyGoal: nextGoal,
              currency: currency.code
            }, activeUserIdRef.current);
            dirtyIdsRef.current.clear();
            persistDirtyIds(userId);
          }
        }
      } catch (err) {
        console.warn('Auto Supabase sync on mount:', err);
      } finally {
        if (isMounted) {
          setIsSyncing(false);
          setIsInitialCloudLoaded(true);
        }
      }
    };

    runAutomaticInitialSync();

    // 2. Real-time Subscription strictly filtered to this userId
    const unsubscribeSupabase = subscribeToSupabaseUserData(syncId, (remoteData) => {
      if (!isMounted || !remoteData || activeUserIdRef.current !== userId) return;

      const delSet = deletedIdsRef.current;
      const dirtySet = dirtyIdsRef.current;

      const nextIncomes = Array.isArray(remoteData.incomes)
        ? reconcileRemoteList(remoteData.incomes, incomesRef.current, dirtySet, delSet)
        : incomesRef.current;
      const nextStudents = Array.isArray(remoteData.students)
        ? reconcileRemoteList(remoteData.students, studentsRef.current, dirtySet, delSet)
        : studentsRef.current;
      const nextWithdrawals = Array.isArray(remoteData.withdrawals)
        ? reconcileRemoteList(remoteData.withdrawals, withdrawalsRef.current, dirtySet, delSet)
        : withdrawalsRef.current;
      const nextJobs = (Array.isArray(remoteData.jobs) && remoteData.jobs.length > 0)
        ? remoteData.jobs
        : jobsRef.current;
      const nextGoal = remoteData.monthlyGoal || monthlyGoalRef.current;

      // Ignore self-echo when nothing actually changed
      const incomingSignature = computeSyncSignature({
        incomes: nextIncomes,
        students: nextStudents,
        withdrawals: nextWithdrawals,
        jobs: nextJobs,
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
      if (remoteData.monthlyGoal) {
        monthlyGoalRef.current = nextGoal;
        setMonthlyGoal(nextGoal);
        saveScopedKey(userId, 'goal', String(nextGoal));
      }
    });

    return () => {
      isMounted = false;
      unsubscribeSupabase();
    };
  }, [activeUserId, cloudSyncId, cloudUser?.id]);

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
        withdrawals: withdrawalsRef.current,
        monthlyGoal: monthlyGoalRef.current,
        currency: currency.code
      };

      await syncUserDataToSupabase(syncId, payload, activeUserIdRef.current);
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

  // Explicit Manual Pull: Fetch latest data from Supabase and merge safely
  const handleManualPullFromCloud = async () => {
    const syncId = cloudSyncIdRef.current;
    const userId = activeUserIdRef.current;
    if (!syncId || !userId) {
      showToast('أنت تستخدم حساباً محلياً غير مرتبط بالسحابة.', 'info');
      return;
    }

    setIsSyncing(true);
    try {
      const remoteData = await fetchUserDataFromSupabase(syncId);
      const firestoreData = null;

      if (remoteData || firestoreData) {
        const nextIncomes = mergeInitialLists(remoteData?.incomes, firestoreData?.incomes, incomesRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextStudents = mergeInitialLists(remoteData?.students, firestoreData?.students, studentsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextWithdrawals = mergeInitialLists(remoteData?.withdrawals, firestoreData?.withdrawals, withdrawalsRef.current, dirtyIdsRef.current, deletedIdsRef.current);
        const nextJobs =
          (remoteData?.jobs && remoteData.jobs.length > 0)
            ? remoteData.jobs
            : (firestoreData?.jobs && firestoreData.jobs.length > 0)
              ? firestoreData.jobs
              : jobsRef.current;
        const nextGoal = remoteData?.monthlyGoal || firestoreData?.monthlyGoal || monthlyGoalRef.current;

        incomesRef.current = nextIncomes;
        studentsRef.current = nextStudents;
        withdrawalsRef.current = nextWithdrawals;
        jobsRef.current = nextJobs;
        monthlyGoalRef.current = nextGoal;
        dirtyIdsRef.current.clear();
        persistDirtyIds(userId);

        setIncomes(nextIncomes);
        setStudents(nextStudents);
        setWithdrawals(nextWithdrawals);
        setJobs(nextJobs);
        setMonthlyGoal(nextGoal);

        saveScopedKey(userId, 'incomes', nextIncomes);
        saveScopedKey(userId, 'students', nextStudents);
        saveScopedKey(userId, 'withdrawals', nextWithdrawals);
        saveScopedKey(userId, 'jobs', nextJobs);
        saveScopedKey(userId, 'goal', String(nextGoal));

        lastSyncedSignatureRef.current = computeSyncSignature({
          incomes: nextIncomes,
          students: nextStudents,
          withdrawals: nextWithdrawals,
          jobs: nextJobs,
          monthlyGoal: nextGoal
        });

        showToast(`تم تحديث وجلب البيانات من السحابة بنجاح (${nextIncomes.length} إيراد، ${nextStudents.length} طالب)! 🔄`, 'success');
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
      .reduce((acc, curr) => acc + curr.amount, 0);
  }, [currentMonthIncomes]);

  const pendingTotal = useMemo(() => {
    return currentMonthIncomes
      .filter((i) => i.status === 'pending')
      .reduce((acc, curr) => acc + curr.amount, 0);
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
      if (map[item.category] !== undefined) {
        map[item.category] += item.amount;
      } else {
        map[item.category] = (map[item.category] || 0) + item.amount;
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
        .reduce((acc, curr) => acc + curr.amount, 0);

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

  const handleToggleStatus = (id) => {
    const userId = activeUserIdRef.current;
    let nextToastText = '';
    const updated = incomesRef.current.map((item) => {
      if (item.id === id) {
        const nextStatus = item.status === 'received' ? 'pending' : 'received';
        nextToastText = nextStatus === 'received'
          ? `تم تحويل "${item.title}" إلى مُستلم ✅`
          : `تم تحويل "${item.title}" إلى قيد الانتظار ⏳`;
        return { ...item, status: nextStatus };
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
    persistDirtyIds(userId);
    syncToAllBackends({ students: updated }, [safeStudent.id]);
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
    showToast('تم حذف الطالب بنجاح', 'info');
  };

  // Fast One-Click Student Payment Recording (Idempotent: prevents double-tap duplicates)
  const handleRecordStudentPayment = (student) => {
    const userId = activeUserIdRef.current;
    const normSelected = normalizeDateString(selectedMonth);
    const alreadyPaid = incomesRef.current.some(
      (inc) =>
        inc.studentId === student.id &&
        inc.status === 'received' &&
        normalizeDateString(inc.date).startsWith(normSelected)
    );
    if (alreadyPaid) {
      showToast(`تم تسجيل سداد اشتراك الطالب "${student.name}" لهذا الشهر بالفعل.`, 'info');
      return false;
    }

    const newIncome = {
      id: createUniqueId('inc'),
      jobId: 'job-online',
      studentId: student.id,
      studentName: student.name,
      title: `اشتراك شهر ${currentMonthName} - الطالب ${student.name}`,
      amount: student.monthlyFee,
      category: 'students',
      date: `${selectedMonth}-01`,
      status: 'received',
      isRecurring: false,
      client: student.name,
      notes: `تم السداد لمرحلة ${student.grade}`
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
        setIsStudentsModalOpen(false);
        setIsStudentModalOpen(false);
        setIsJobModalOpen(false);
        setIsInstallModalOpen(false);
        setIsRecoveryModalOpen(false);

        try {
          await supabase.auth.signOut();
        } catch (e) {}

        // Archive legacy global keys safely if present, without destroying user data on logout
        archiveAndClearLegacyGlobalDataKeys(activeUserIdRef.current);
        incomesRef.current = [];
        studentsRef.current = [];
        withdrawalsRef.current = [];
        jobsRef.current = DEFAULT_JOBS;
        monthlyGoalRef.current = 35000;
        deletedIdsRef.current = new Set();
        dirtyIdsRef.current = new Set();
        lastSyncedSignatureRef.current = '';

        setIncomes([]);
        setStudents([]);
        setWithdrawals([]);
        setJobs(DEFAULT_JOBS);
        setMonthlyGoal(35000);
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
          onLoginSuccess={(user, supaUser) => {
            setIsAuthModalOpen(false);
            setIsFirebaseModalOpen(false);
            if (supaUser) setCloudUser(supaUser);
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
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

      {/* Navigation Header */}
      <Navbar
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        currentUser={currentUser}
        cloudUser={cloudUser}
        isSyncing={isSyncing}
        activeTab={activeTab}
        onSwitchTab={handleSwitchTab}
        withdrawalsCount={currentMonthWithdrawals.length}
        incomesCount={currentMonthIncomes.length}
        onOpenCloudSync={() => {
          if (cloudUser) {
            setIsAuthModalOpen(true);
          } else {
            setIsFirebaseModalOpen(true);
          }
        }}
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
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onTriggerInstall={handleTriggerInstall}
        canInstallPrompt={!!deferredPrompt}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-[1550px] w-full mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-8 animate-fade-in">
        
        {/* Top Page Navigation Tabs */}
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <div className="flex w-full sm:w-auto p-1.5 bg-slate-200/70 dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={() => handleSwitchTab('incomes')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                activeTab === 'incomes'
                  ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-md shadow-slate-900/5 ring-1 ring-slate-900/5'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>الإيرادات والدخل</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                activeTab === 'incomes'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                  : 'bg-slate-300/60 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
              }`}>
                {currentMonthIncomes.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('withdrawals')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all active:scale-95 ${
                activeTab === 'withdrawals'
                  ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-md shadow-slate-900/5 ring-1 ring-slate-900/5'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Coins className="w-4 h-4 shrink-0" />
              <span>المسحوبات والمصروفات</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                activeTab === 'withdrawals'
                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                  : 'bg-slate-300/60 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
              }`}>
                {currentMonthWithdrawals.length}
              </span>
            </button>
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

        {activeTab === 'incomes' ? (
          <>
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
            />

            {/* Specialized Job Breakdown Cards (Company, Center, Online Students, Private Work) */}
            <JobsSummaryCards
              jobs={jobs}
              currentMonthIncomes={currentMonthIncomes}
              students={students}
              currency={currency}
              onOpenAddJob={() => {
                setEditingJob(null);
                setIsJobModalOpen(true);
              }}
              onEditJob={(job) => {
                setEditingJob(job);
                setIsJobModalOpen(true);
              }}
              onOpenStudentsModal={() => setIsStudentsModalOpen(true)}
              onOpenAddIncomeWithJob={handleOpenAddIncomeWithJob}
            />

            {/* Smart Financial Insights */}
            <SmartInsights
              receivedTotal={receivedTotal}
              overallTotal={overallTotal}
              incomes={currentMonthIncomes}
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
                  سجل مدفوعات وإيرادات شهر {currentMonthName}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  فلترة وتصفية حسب كل جهة عمل (شركة، سنتر، طلبة، شغل خاص)
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                اضغط على علامة الحالة للتغيير الفوري بين (مستلم / معلق)
              </span>
            </div>

            <IncomeTable
              incomes={currentMonthIncomes}
              jobs={jobs}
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
        ) : (
          /* Dedicated Withdrawals Page */
          <WithdrawalsPage
            withdrawals={currentMonthWithdrawals}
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
        )}

      </main>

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
        initialJobId={initialJobIdForModal}
        onOpenAddStudent={() => {
          setEditingStudent(null);
          setIsStudentModalOpen(true);
        }}
      />

      <WithdrawalModal
        isOpen={isWithdrawalModalOpen}
        onClose={() => setIsWithdrawalModalOpen(false)}
        onSaveWithdrawal={handleSaveWithdrawal}
        editingWithdrawal={editingWithdrawal}
        defaultDate={`${selectedMonth}-01`}
        currency={currency}
        showToast={showToast}
      />

      <StudentsManagerModal
        isOpen={isStudentsModalOpen}
        onClose={() => setIsStudentsModalOpen(false)}
        students={students}
        currentMonthIncomes={currentMonthIncomes}
        selectedMonth={selectedMonth}
        currency={currency}
        onOpenAddStudent={() => {
          setEditingStudent(null);
          setIsStudentModalOpen(true);
        }}
        onEditStudent={(std) => {
          setEditingStudent(std);
          setIsStudentModalOpen(true);
        }}
        onDeleteStudent={handleDeleteStudent}
        onRecordStudentPayment={handleRecordStudentPayment}
        openConfirm={openConfirm}
        showToast={showToast}
      />

      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSaveStudent={handleSaveStudent}
        editingStudent={editingStudent}
        currency={currency}
        showToast={showToast}
      />

      <JobModal
        isOpen={isJobModalOpen}
        onClose={() => setIsJobModalOpen(false)}
        onSaveJob={handleSaveJob}
        editingJob={editingJob}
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
        onSaveUser={setCurrentUser}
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

      <ModalWrapper
        isOpen={isRecoveryModalOpen}
        onClose={() => {
          setIsRecoveryModalOpen(false);
          setNewRecoveryPassword('');
          setConfirmRecoveryPassword('');
        }}
        maxWidth="max-w-md"
        className="p-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              تعيين كلمة مرور جديدة
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أدخل كلمة المرور الجديدة لحسابك على رصيدي
            </p>
          </div>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newRecoveryPassword || newRecoveryPassword.length < 6) {
              showToast('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل', 'error');
              return;
            }
            if (newRecoveryPassword !== confirmRecoveryPassword) {
              showToast('كلمتا المرور غير متطابقتين', 'error');
              return;
            }
            setIsUpdatingPassword(true);
            try {
              const { error } = await supabase.auth.updateUser({ password: newRecoveryPassword });
              if (error) throw error;
              showToast('تم تحديث كلمة المرور بنجاح! 🔐', 'success');
              setNewRecoveryPassword('');
              setConfirmRecoveryPassword('');
              setIsRecoveryModalOpen(false);
            } catch (err) {
              showToast(err.message || 'تعذر تحديث كلمة المرور', 'error');
            } finally {
              setIsUpdatingPassword(false);
            }
          }}
          className="space-y-3"
        >
          <input
            type="password"
            value={newRecoveryPassword}
            onChange={(e) => setNewRecoveryPassword(e.target.value)}
            placeholder="كلمة المرور الجديدة (6 أحرف فأكثر)"
            required
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <input
            type="password"
            value={confirmRecoveryPassword}
            onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
            placeholder="تأكيد كلمة المرور الجديدة"
            required
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={isUpdatingPassword}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors disabled:opacity-50"
          >
            {isUpdatingPassword ? 'جاري الحفظ...' : 'حفظ كلمة المرور الجديدة'}
          </button>
        </form>
      </ModalWrapper>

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
              monthlyGoal: data.monthlyGoal || monthlyGoalRef.current
            });
          }
        }}
        onResetToSample={() => {
          const userId = activeUserIdRef.current;
          incomesRef.current = [];
          studentsRef.current = [];
          withdrawalsRef.current = [];
          setIncomes([]);
          setStudents([]);
          setWithdrawals([]);
          saveScopedKey(userId, 'incomes', []);
          saveScopedKey(userId, 'students', []);
          saveScopedKey(userId, 'withdrawals', []);
          syncToAllBackends({ incomes: [], students: [], withdrawals: [] });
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

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 py-6 px-4 text-center text-xs text-slate-500 space-y-1.5">
        <p>تطبيق رصيدي لإدارة وتتبع الدخل ومصادر العمل والطلاب</p>
        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          تم التطوير بواسطة{' '}
          <span className="font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
            Eng/Galal Elaasar
          </span>
        </p>
      </footer>

    </div>
  );
}
