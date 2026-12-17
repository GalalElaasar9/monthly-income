export const CATEGORIES = [
  { id: 'salary', name: 'راتب أساسي', color: '#10b981', bgColor: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300', icon: 'Briefcase' },
  { id: 'center', name: 'سنتر / أكاديمية', color: '#3b82f6', bgColor: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300', icon: 'GraduationCap' },
  { id: 'students', name: 'طلبة أونلاين', color: '#8b5cf6', bgColor: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300', icon: 'Users' },
  { id: 'private', name: 'شغل خاص / فريلانس', color: '#f59e0b', bgColor: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300', icon: 'Laptop' },
  { id: 'investments', name: 'استثمارات وأرباح', color: '#06b6d4', bgColor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300', icon: 'TrendingUp' },
  { id: 'bonus', name: 'مكافآت وحوافز', color: '#ec4899', bgColor: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300', icon: 'Award' },
  { id: 'other', name: 'مصادر أخرى', color: '#64748b', bgColor: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300', icon: 'CircleDollarSign' },
];

export const DEFAULT_JOBS = [
  {
    id: 'job-company',
    title: 'وظيفة الشركة',
    category: 'salary',
    type: 'fixed',
    defaultAmount: 0,
    color: '#10b981',
    icon: 'Building2',
    description: 'الراتب الأساسي الثابت من الشركة'
  },
  {
    id: 'job-center',
    title: 'سنتر التدريب / الأكاديمية',
    category: 'center',
    type: 'variable',
    defaultAmount: 0,
    color: '#3b82f6',
    icon: 'GraduationCap',
    description: 'مستحقات التدريس بالسنتر'
  },
  {
    id: 'job-online',
    title: 'تدريس أونلاين (طلبة)',
    category: 'students',
    type: 'students',
    defaultAmount: 0,
    color: '#8b5cf6',
    icon: 'Users',
    description: 'مدفوعات اشتراكات الطلاب الشهرية (تجميعي تلقائي)'
  },
  {
    id: 'job-private',
    title: 'شغل خاص / فريلانس',
    category: 'private',
    type: 'variable',
    defaultAmount: 0,
    color: '#f59e0b',
    icon: 'Briefcase',
    description: 'مشاريع واستشارات خاصة خارج الدوام'
  }
];

// Clean - Zero dummy students
export const INITIAL_STUDENTS = [];

export const DEFAULT_CURRENCY = { code: 'EGP', symbol: 'ج.م', name: 'جنيه مصري' };

export const CURRENCIES = [
  DEFAULT_CURRENCY,
  { code: 'USD', symbol: '$', name: 'دولار أمريكي' },
  { code: 'SAR', symbol: 'ر.س', name: 'ريال سعودي' },
  { code: 'AED', symbol: 'د.إ', name: 'درهم إماراتي' },
  { code: 'EUR', symbol: '€', name: 'يورو' },
  { code: 'KWD', symbol: 'د.ك', name: 'دينار كويتي' },
];

export const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

// Clean - Zero dummy incomes
export const INITIAL_DATA = [];

export const WITHDRAWAL_REASONS = [
  'طعام وتسوق',
  'مواصلات وبنزين',
  'إيجار وفواتير',
  'التزامات وأقساط',
  'مصاريف شخصية وعائلية',
  'مشتريات وتجهيزات عمل',
  'ترفيه وسفر',
  'طوارئ وعلاج',
  'سحب نقدي (كاش)',
  'أخرى'
];

export const DEFAULT_WALLETS = [
  { id: 'wallet-cash', name: 'محفظة الكاش', type: 'cash', initialBalance: 0, color: '#10b981', notes: 'النقدية المتاحة باليد' },
  { id: 'wallet-bank', name: 'الحساب البنكي', type: 'bank', initialBalance: 0, color: '#3b82f6', notes: 'الحساب البنكي الأساسي' },
  { id: 'wallet-ewallet', name: 'محفظة إلكترونية / إنستاباي', type: 'ewallet', initialBalance: 0, color: '#8b5cf6', notes: 'فودافون كاش أو إنستاباي' }
];

export const WALLET_TYPES = [
  { id: 'cash', label: 'كاش (نقدي)', icon: 'Banknote', color: '#10b981' },
  { id: 'bank', label: 'حساب بنكي', icon: 'Landmark', color: '#3b82f6' },
  { id: 'ewallet', label: 'محفظة إلكترونية', icon: 'Smartphone', color: '#8b5cf6' },
  { id: 'card', label: 'بطاقة ائتمان / فيزا', icon: 'CreditCard', color: '#f59e0b' }
];

export const GOAL_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4'];

export const BUILTIN_JOB_IDS = [
  'job-company',
  'job-center',
  'job-online',
  'job-private',
  'job-bonus',
  'job-invest'
];

export const USER_PROFILES = {
  personal: {
    id: 'personal',
    label: 'إدارة مالية شاملة',
    dashboardBadge: 'حساب شخصي شامل',
    heroSubtitle: 'تنظيم دخلك ومصروفاتك ومحافظك وأهداف الادخار بذكاء',
    sourcesTitle: 'مصادر الدخل',
    sourcesSubtitle: 'تتبع دخلك الأساسي والإضافي واستثماراتك',
    shortDesc: 'دخل، مصروفات، محافظ، ميزانيات، وادخار لأي شخص',
    defaultRole: 'إدارة مالية شخصية',
    enableClients: false,
    clientsLabel: 'الاشتراكات والعملاء',
    clientSingular: 'عميل',
    groupLabel: 'الباقة / الفئة',
    kpi: {
      netTitle: 'صافي الرصيد المتبقي',
      netSub: 'الدخل المحصل ناقص إجمالي المبالغ المسحوبة',
      expensesTitle: 'إجمالي المصروفات والسحوبات',
      expensesSub: 'المبالغ الشخصية والمصروفات التي تم سحبها هذا الشهر',
      expenseBtn: 'تسجيل مصروف',
      receivedTitle: 'الدخل المحصل',
      pendingTitle: 'مستحقات متوقعة',
      totalTitle: 'المجموع الكلي',
      goalTitle: 'الهدف الشهري',
      tableTitle: 'سجل الدخل والمعاملات',
      jobModalSubtitle: 'إضافة مصدر دخل شخصي جديد (راتب، استثمار، دخل إضافي)',
      jobTitlePlaceholder: 'مثال: عوائد استثمار، مشروع جانبي، راتب إضافي...',
      jobDescPlaceholder: 'مثال: دخل شهري ثابت أو عائد متغير',
      searchPlaceholder: 'ابحث في البيان، المصدر، أو الملاحظات...'
    },
    groupPresets: [
      { label: 'باقة شهرية', defaultFee: 500 },
      { label: 'مشروع / خدمة', defaultFee: 1500 },
      { label: 'اشتراك خاص', defaultFee: 300 }
    ],
    defaultJobs: [
      { id: 'job-company', title: 'الدخل الأساسي / الراتب', category: 'salary', type: 'fixed', defaultAmount: 0, color: '#10b981', icon: 'Building2', description: 'الدخل الشهري الأساسي أو الراتب' },
      { id: 'job-private', title: 'دخل إضافي / أعمال جانبية', category: 'private', type: 'variable', defaultAmount: 0, color: '#f59e0b', icon: 'Laptop', description: 'أي مشاريع أو مهام جانبية' },
      { id: 'job-invest', title: 'استثمارات وأرباح', category: 'investments', type: 'variable', defaultAmount: 0, color: '#06b6d4', icon: 'TrendingUp', description: 'عوائد شهادات أو أسهم أو أرباح' }
    ]
  },
  employee: {
    id: 'employee',
    label: 'موظف',
    dashboardBadge: 'مساحة الموظف',
    heroSubtitle: 'متابعة الراتب الشهري، الحوافز، الأقساط، وسقوف الميزانية',
    sourcesTitle: 'الراتب ومصادر الدخل',
    sourcesSubtitle: 'الراتب الأساسي، الحوافز والأوفر تايم، والدخل الإضافي',
    shortDesc: 'راتب ثابت، حوافز، مصروفات شهرية، وميزانية',
    defaultRole: 'موظف',
    enableClients: false,
    clientsLabel: 'جهات ومشتركين',
    clientSingular: 'جهة',
    groupLabel: 'التصنيف',
    kpi: {
      netTitle: 'صافي المتبقي من الراتب',
      netSub: 'الراتب والحوافز المحصلة ناقص المصروفات والالتزامات',
      expensesTitle: 'المصروفات والفواتير',
      expensesSub: 'إجمالي المصروفات والأقساط المسددة خلال هذا الشهر',
      expenseBtn: 'تسجيل مصروف',
      receivedTitle: 'الراتب والحوافز المستلمة',
      pendingTitle: 'حوافز ومستحقات منتظرة',
      totalTitle: 'إجمالي الدخل الشهري',
      goalTitle: 'هدف الدخل / الادخار',
      tableTitle: 'سجل الراتب والحوافز الشهرية',
      jobModalSubtitle: 'إضافة جهة عمل ثانية، حوافز، أو مصدر دخل إضافي',
      jobTitlePlaceholder: 'مثال: شركة التقنية، مكافآت سنوية، عمل جزئي...',
      jobDescPlaceholder: 'مثال: راتب ثابت، أوفر تايم، أو عمل مسائي',
      searchPlaceholder: 'ابحث باسم الراتب، المكافأة، جهة العمل...'
    },
    groupPresets: [
      { label: 'استشارة جانبية', defaultFee: 500 },
      { label: 'عمل إضافي', defaultFee: 1000 }
    ],
    defaultJobs: [
      { id: 'job-company', title: 'الراتب الشهري', category: 'salary', type: 'fixed', defaultAmount: 0, color: '#10b981', icon: 'Building2', description: 'الراتب الثابت من جهة العمل' },
      { id: 'job-bonus', title: 'مكافآت وأوفر تايم', category: 'bonus', type: 'variable', defaultAmount: 0, color: '#ec4899', icon: 'Award', description: 'حوافز ومكافآت وإضافي' },
      { id: 'job-private', title: 'شغل إضافي جانبي', category: 'private', type: 'variable', defaultAmount: 0, color: '#f59e0b', icon: 'Laptop', description: 'أعمال حرة خارج أوقات الدوام' }
    ]
  },
  freelancer: {
    id: 'freelancer',
    label: 'فريلانسر / عمل حر',
    dashboardBadge: 'مساحة المستقل',
    heroSubtitle: 'إدارة المشاريع، عقود العملاء الشهرية، والمستحقات المنتظرة',
    sourcesTitle: 'مشاريع وعقود العمل الحر',
    sourcesSubtitle: 'مشاريع فريلانس، عقود عملاء شهرية، واستشارات',
    shortDesc: 'مشاريع، عقود عملاء شهرية، ومحافظ استلام',
    defaultRole: 'مستقل (Freelancer)',
    enableClients: true,
    clientsLabel: 'العملاء والعقود',
    clientSingular: 'عميل',
    groupLabel: 'نوع التعاقد',
    kpi: {
      netTitle: 'صافي أرباح العمل الحر',
      netSub: 'الدفعات المقبوضة من العملاء ناقص مصاريف التشغيل والسحب',
      expensesTitle: 'مصاريف العمل والسحوبات',
      expensesSub: 'اشتراكات الأدوات، التسويق، والسحوبات الشخصية',
      expenseBtn: 'تسجيل مصروف',
      receivedTitle: 'دفعات مقبوضة',
      pendingTitle: 'فواتير ومشاريع معلقة',
      totalTitle: 'إجمالي تعاقدات الشهر',
      goalTitle: 'الهدف الشهري للمستقل',
      tableTitle: 'سجل المشاريع وفواتير العملاء',
      jobModalSubtitle: 'إضافة قناة عمل حر جديدة (منصة، عميل مباشر، استشارات)',
      jobTitlePlaceholder: 'مثال: مشاريع تصميم، منصة مستقل، عقد استشاري...',
      jobDescPlaceholder: 'مثال: تطوير مواقع وتطبيقات أو باقات شهرية',
      searchPlaceholder: 'ابحث باسم المشروع، العميل، أو المنصة...'
    },
    groupPresets: [
      { label: 'عقد شهري (Retainer)', defaultFee: 3000 },
      { label: 'مشروع متكامل', defaultFee: 5000 },
      { label: 'صيانة ودعم', defaultFee: 1000 }
    ],
    defaultJobs: [
      { id: 'job-private', title: 'مشاريع فريلانس', category: 'private', type: 'variable', defaultAmount: 0, color: '#f59e0b', icon: 'Laptop', description: 'مشاريع تسليم فردية للعملاء' },
      { id: 'job-online', title: 'عقود واشتراكات شهرية', category: 'students', type: 'students', defaultAmount: 0, color: '#8b5cf6', icon: 'Users', description: 'عملاء بعقود متابعة شهرية ثابتة' },
      { id: 'job-company', title: 'استشارات وتدريب', category: 'salary', type: 'variable', defaultAmount: 0, color: '#10b981', icon: 'Briefcase', description: 'جلسات استشارية وخدمات سريعة' }
    ]
  },
  business: {
    id: 'business',
    label: 'صاحب مشروع / نشاط تجاري',
    dashboardBadge: 'إدارة النشاط التجاري',
    heroSubtitle: 'متابعة المبيعات، باقات المشتركين، ومصاريف التشغيل وصافي الربح',
    sourcesTitle: 'قنوات المبيعات والإيرادات',
    sourcesSubtitle: 'المبيعات المباشرة، اشتراكات العملاء، والخدمات والعقود',
    shortDesc: 'مبيعات، باقات مشتركين، مصاريف تشغيل، وصافي ربح',
    defaultRole: 'صاحب مشروع',
    enableClients: true,
    clientsLabel: 'العملاء والمشتركين',
    clientSingular: 'عميل',
    groupLabel: 'الباقة / الفئة',
    kpi: {
      netTitle: 'صافي ربح النشاط المتبقي',
      netSub: 'إجمالي المبيعات المحصلة ناقص مصاريف التشغيل والمسحوبات',
      expensesTitle: 'مصاريف التشغيل والمسحوبات',
      expensesSub: 'الإيجار، المشتريات، الرواتب، والتكاليف التشغيلية هذا الشهر',
      expenseBtn: 'مصروف تشغيل',
      receivedTitle: 'مبيعات وإيرادات محصلة',
      pendingTitle: 'فواتير آجلة ومستحقات',
      totalTitle: 'إجمالي مبيعات الشهر',
      goalTitle: 'هدف المبيعات الشهري',
      tableTitle: 'دفتر المبيعات والتحصيلات',
      jobModalSubtitle: 'إضافة قناة بيع أو فرع أو خط إيراد جديد لمشروعك',
      jobTitlePlaceholder: 'مثال: المتجر الإلكتروني، فرع المعادي، عقود الشركات...',
      jobDescPlaceholder: 'مثال: مبيعات التجزئة أو باقات الاشتراك الشهرية',
      searchPlaceholder: 'ابحث باسم الفاتورة، العميل، أو قناة البيع...'
    },
    groupPresets: [
      { label: 'باقة أساسية', defaultFee: 500 },
      { label: 'باقة احترافية', defaultFee: 1200 },
      { label: 'باقة VIP', defaultFee: 2500 }
    ],
    defaultJobs: [
      { id: 'job-company', title: 'المبيعات المباشرة', category: 'salary', type: 'variable', defaultAmount: 0, color: '#10b981', icon: 'Store', description: 'إيرادات المبيعات اليومية والشهرية' },
      { id: 'job-online', title: 'اشتراكات وباقات العملاء', category: 'students', type: 'students', defaultAmount: 0, color: '#8b5cf6', icon: 'Users', description: 'متابعة تحصيل اشتراكات العملاء' },
      { id: 'job-private', title: 'خدمات وعقود خاصة', category: 'private', type: 'variable', defaultAmount: 0, color: '#f59e0b', icon: 'Briefcase', description: 'تعاقدات وصفقات مخصصة' },
      { id: 'job-invest', title: 'عوائد وشراكات', category: 'investments', type: 'variable', defaultAmount: 0, color: '#06b6d4', icon: 'TrendingUp', description: 'عوائد استثمارية وتوزيعات' }
    ]
  },
  teacher: {
    id: 'teacher',
    label: 'معلم / محاضر',
    dashboardBadge: 'مساحة المعلم والمحاضر',
    heroSubtitle: 'إدارة الرواتب، السناتر، واشتراكات الطلاب أونلاين بسهولة',
    sourcesTitle: 'جهات التدريس ومصادر الدخل',
    sourcesSubtitle: 'المدرسة أو الشركة، السناتر، الطلاب أونلاين، والشغل الخاص',
    shortDesc: 'راتب، سناتر وأكاديميات، ومتابعة الطلاب أونلاين',
    defaultRole: 'معلم ومحاضر',
    enableClients: true,
    clientsLabel: 'الطلاب والاشتراكات',
    clientSingular: 'طالب',
    groupLabel: 'المرحلة الدراسية',
    kpi: {
      netTitle: 'صافي الرصيد المتبقي',
      netSub: 'الدخل المحصل ناقص إجمالي المبالغ المسحوبة',
      expensesTitle: 'إجمالي المسحوبات والمصروفات',
      expensesSub: 'المبالغ الشخصية والمصروفات التي تم سحبها هذا الشهر',
      expenseBtn: 'تسجيل سحب',
      receivedTitle: 'مستحقات محصلة',
      pendingTitle: 'مستحقات معلقة',
      totalTitle: 'المجموع الكلي',
      goalTitle: 'الهدف الشهري',
      tableTitle: 'سجل مدفوعات التدريس والاشتراكات',
      jobModalSubtitle: 'إضافة مصدر دخل جديد (مثل سنتر، مدرسة، منصة تدريس)',
      jobTitlePlaceholder: 'مثال: سنتر الأمل، مدرسة النور، دروس أونلاين...',
      jobDescPlaceholder: 'مثال: دوام جزئي مسائي يومين في الأسبوع',
      searchPlaceholder: 'ابحث بالاسم، الطالب، السنتر، الملاحظات...'
    },
    groupPresets: [
      { label: 'أولى ثانوي', defaultFee: 250 },
      { label: 'تانية ثانوي', defaultFee: 300 },
      { label: 'ثانوية عامة', defaultFee: 400 }
    ],
    defaultJobs: DEFAULT_JOBS
  }
};

export const UNIVERSAL_PROFILE_CONFIG = {
  id: 'universal',
  label: 'منصة رصيدي الشاملة',
  dashboardBadge: 'إدارة مالية شاملة',
  heroSubtitle: 'إدارة الراتب، المشاريع، المبيعات، الاشتراكات، المصروفات والأهداف في مكان واحد',
  sourcesTitle: 'مصادر الدخل والإيرادات',
  sourcesSubtitle: 'سجل مصادر دخلك أو أعمالك أو مبيعاتك واشتراكاتك بحرية',
  shortDesc: 'يناسب الموظفين، أصحاب المشاريع، الفريلانسرز، المعلمين، والأفراد',
  defaultRole: 'إدارة مالية شاملة',
  enableClients: true,
  clientsLabel: 'الطلاب والعملاء والاشتراكات',
  clientSingular: 'مشترك / طالب',
  groupLabel: 'الفئة / الباقة / المرحلة',
  kpi: {
    netTitle: 'صافي الرصيد المتبقي',
    netSub: 'الدخل المحصل ناقص إجمالي المبالغ المسحوبة والمصروفات',
    expensesTitle: 'إجمالي المسحوبات والمصروفات',
    expensesSub: 'المصروفات الشخصية أو التشغيلية المسجلة هذا الشهر',
    expenseBtn: 'سحب / مصروف',
    receivedTitle: 'الدخل المحصل',
    pendingTitle: 'مستحقات معلقة',
    totalTitle: 'المجموع الكلي',
    goalTitle: 'الهدف الشهري',
    tableTitle: 'سجل الدخل والإيرادات',
    jobModalSubtitle: 'أضف أي مصدر دخل (وظيفة، مشروع، متجر، سنتر، استثمار...)',
    jobTitlePlaceholder: 'مثال: الراتب الأساسي، مبيعات المتجر، سنتر الأمل، مشروع فريلانس...',
    jobDescPlaceholder: 'وصف مختصر لمصدر الدخل',
    searchPlaceholder: 'ابحث باسم البند، العميل/الطالب، مصدر الدخل، أو الملاحظات...'
  },
  groupPresets: [],
  defaultJobs: [
    { id: 'job-company', title: 'الدخل / العمل الأساسي', category: 'salary', type: 'fixed', defaultAmount: 0, color: '#10b981', icon: 'Building2', description: 'الراتب الشهري أو الدخل الرئيسي الثابت' },
    { id: 'job-private', title: 'المشاريع والمبيعات الخاصة', category: 'private', type: 'variable', defaultAmount: 0, color: '#f59e0b', icon: 'Briefcase', description: 'مبيعات، عمل حر، أو مشاريع وأعمال إضافية' },
    { id: 'job-online', title: 'الاشتراكات والعملاء / الطلاب', category: 'students', type: 'students', defaultAmount: 0, color: '#8b5cf6', icon: 'Users', description: 'تحصيل اشتراكات العملاء أو المشتركين أو الطلاب' },
    { id: 'job-invest', title: 'استثمارات ومصادر أخرى', category: 'investments', type: 'variable', defaultAmount: 0, color: '#06b6d4', icon: 'TrendingUp', description: 'أرباح، عوائد، ومصادر دخل متنوعة' }
  ]
};

export const getProfileConfig = (profileId) => {
  if (profileId === 'universal') return UNIVERSAL_PROFILE_CONFIG;
  return USER_PROFILES[profileId] || USER_PROFILES.personal;
};

export const GRADE_OPTIONS = [
  'أولى ثانوي',
  'تانية ثانوي'
];

export const GRADE_DEFAULT_FEES = {
  'أولى ثانوي': 250,
  'تانية ثانوي': 300
};

// Handles standard, Eastern Arabic (١٢٣), and comma-formatted numbers
export const parseNumberInput = (value) => {
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  if (!value) return 0;
  const arabicNumerals = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const persianNumerals = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  
  let cleaned = String(value).trim();
  for (let i = 0; i < 10; i++) {
    cleaned = cleaned.replaceAll(arabicNumerals[i], String(i));
    cleaned = cleaned.replaceAll(persianNumerals[i], String(i));
  }
  cleaned = cleaned.replace(/,/g, '').replace(/\s/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Normalizes dates from any locale (Arabic numerals, slashes) to YYYY-MM-DD
export const normalizeDateString = (dateStr) => {
  if (!dateStr) return '';
  const arabicNumerals = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const persianNumerals = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  let cleaned = String(dateStr).trim();
  for (let i = 0; i < 10; i++) {
    cleaned = cleaned.replaceAll(arabicNumerals[i], String(i));
    cleaned = cleaned.replaceAll(persianNumerals[i], String(i));
  }
  cleaned = cleaned.replace(/\//g, '-');
  return cleaned;
};



