// Raseedi Fintech Design System Tokens & Class Presets

export const DS = {
  brand: {
    primary: 'emerald',
    secondary: 'teal',
    accent: 'indigo',
    gradientPrimary: 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500',
    gradientVault: 'bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950'
  },
  surfaces: {
    card: 'ds-card rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/90 shadow-sm',
    cardInteractive: 'ds-card-interactive rounded-3xl bg-white dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800/90 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 hover:border-emerald-500/35',
    glass: 'bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/70 dark:border-slate-800/80',
    heroVault: 'ds-hero-vault rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white border border-emerald-500/20 shadow-xl shadow-slate-950/20'
  },
  buttons: {
    primary: 'btn-shine inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold shadow-md shadow-emerald-500/20 hover:shadow-lg transition-all duration-200 active:scale-95',
    secondary: 'inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold border border-slate-200/80 dark:border-slate-700/80 transition-all duration-200 active:scale-95',
    accent: 'btn-shine inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold shadow-md shadow-indigo-500/20 transition-all duration-200 active:scale-95',
    danger: 'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold shadow-md shadow-rose-500/20 transition-all duration-200 active:scale-95'
  },
  typography: {
    h1: 'text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white',
    h2: 'text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white',
    kpi: 'text-2xl sm:text-4xl font-black tracking-tight tabular-nums sensitive-amount',
    kpiCompact: 'text-lg sm:text-2xl font-black tracking-tight tabular-nums sensitive-amount',
    caption: 'text-xs text-slate-500 dark:text-slate-400'
  },
  badges: {
    success: 'inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
    warning: 'inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
    danger: 'inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60',
    info: 'inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60'
  }
};
