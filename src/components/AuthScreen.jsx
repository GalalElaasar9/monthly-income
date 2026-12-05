import React, { useState } from 'react';
import {
  Wallet,
  Lock,
  Mail,
  User,
  LogIn,
  UserPlus,
  ShieldCheck,
  GraduationCap,
  Building2,
  Sun,
  Moon,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  RefreshCw
} from 'lucide-react';
import { supabase } from '../supabase';

const mapSupabaseAuthError = (error, isRegister) => {
  const msg = String(error?.message || '').toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return {
      message:
        'البريد الإلكتروني أو كلمة المرور غير صحيحة. لو دي أول مرة تستخدم الإيميل ده (أو كنت بتدخل بـ Google قبل كده)، أنشئ حساب جديد بنفس الإيميل أو اضغط استعادة كلمة المرور.',
      suggestRegister: !isRegister,
      canReset: true
    };
  }
  if (msg.includes('email not confirmed')) {
    return {
      message:
        'الحساب مسجل لكن لم يتم تأكيد البريد الإلكتروني بعد. افتح بريدك واضغط على رابط التفعيل، أو أعد إرسال الرابط.',
      canResendConfirm: true
    };
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return {
      message: 'هذا البريد مسجل بالفعل! انتقل لتبويب "تسجيل الدخول" وأدخل كلمة المرور (أو استعد كلمة المرور).',
      canReset: true
    };
  }
  if (msg.includes('password should be at least')) {
    return {
      message: 'كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل.'
    };
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return {
      message: 'صيغة البريد الإلكتروني غير صحيحة، تأكد من كتابته بدون مسافات.'
    };
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return {
      message: 'تم تجاوز عدد المحاولات المسموح به مؤقتاً. انتظر دقيقة ثم حاول مرة أخرى.'
    };
  }
  if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
    return {
      message:
        'تسجيل الدخول عبر Google غير مفعّل بعد في لوحة تحكم Supabase (Authentication > Providers > Google). يمكنك الدخول بالإيميل وكلمة المرور الآن.'
    };
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return {
      message: 'تعذر الاتصال بالإنترنت. تأكد من اتصالك بالشبكة أو استخدم الحساب المحلي بالأسفل.'
    };
  }
  return {
    message: error?.message || 'حدث خطأ أثناء تسجيل الدخول، تأكد من صحة البيانات.'
  };
};

export default function AuthScreen({
  onLoginSuccess,
  darkMode,
  setDarkMode,
  showToast
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('معلم ومطور برمجيات');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState(null); // { message, suggestRegister, canReset, canResendConfirm, isInfo }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    setAuthError(null);

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = 'يرجى كتابة البريد الإلكتروني بشكل صحيح وبدون مسافات.';
      setAuthError({ message: msg });
      showToast(msg, 'error');
      return;
    }

    if (isRegister && !cleanName) {
      const msg = 'يرجى إدخال اسمك الكريم لإنشاء الحساب.';
      setAuthError({ message: msg });
      showToast(msg, 'error');
      return;
    }

    if (password.length < 6) {
      const msg = 'كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل.';
      setAuthError({ message: msg });
      showToast(msg, 'error');
      return;
    }

    setIsLoading(true);

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
            data: {
              full_name: cleanName,
              role: role.trim() || 'معلم ومطور برمجيات'
            }
          }
        });

        if (error) throw error;

        if (data?.user && !data?.session) {
          // Confirm Email is enabled in Supabase: prompt user to confirm inbox link
          const msg = `تم إنشاء الحساب! أرسلنا رابط تفعيل إلى (${cleanEmail}). افتح بريدك واضغط على رابط التأكيد ثم سجل الدخول.`;
          setAuthError({ message: msg, isInfo: true });
          showToast('تم إرسال رابط التفعيل لبريدك الإلكتروني!', 'success');
          setIsRegister(false);
          return;
        }

        const supaUser = data?.user;
        const resolvedEmail = (supaUser?.email || cleanEmail).toLowerCase().trim();
        const userData = {
          name: cleanName || resolvedEmail.split('@')[0],
          email: resolvedEmail,
          role: role.trim() || 'معلم ومطور برمجيات',
          avatar: (cleanName || resolvedEmail).charAt(0).toUpperCase(),
          uid: supaUser?.id,
          isCloud: true,
          isLocalOnly: false
        };
        showToast('تم إنشاء الحساب وتأمين بياناته في السحابة بنجاح!', 'success');
        onLoginSuccess(userData, supaUser);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });

        if (error) throw error;

        const supaUser = data.user;
        const resolvedEmail = (supaUser.email || cleanEmail).toLowerCase().trim();
        const metaName = supaUser.user_metadata?.full_name || supaUser.user_metadata?.name;
        const resolvedName = metaName || resolvedEmail.split('@')[0];
        const userData = {
          name: resolvedName,
          email: resolvedEmail,
          role: supaUser.user_metadata?.role || 'مستخدم سحابي',
          avatar: resolvedName.charAt(0).toUpperCase(),
          uid: supaUser.id,
          isCloud: true,
          isLocalOnly: false
        };
        showToast('تم تسجيل الدخول بنجاح! مرحباً بعودتك.', 'success');
        onLoginSuccess(userData, supaUser);
      }
    } catch (err) {
      console.error('Supabase Auth error:', err);
      const mapped = mapSupabaseAuthError(err, isRegister);
      setAuthError(mapped);
      showToast(mapped.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Resend confirmation email
  const handleResendConfirmation = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
        }
      });
      if (error) throw error;
      const msg = `تمت إعادة إرسال رابط التفعيل إلى (${cleanEmail}). راجع البريد الوارد أو الـ Spam.`;
      setAuthError({ message: msg, isInfo: true });
      showToast(msg, 'success');
    } catch (err) {
      console.error(err);
      showToast('تعذر إعادة إرسال رابط التفعيل، حاول مرة أخرى بعد قليل.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Password Reset Handler
  const handlePasswordReset = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast('اكتب بريدك الإلكتروني أولاً لنرسل لك رابط تعيين كلمة المرور.', 'error');
      return;
    }

    try {
      setIsLoading(true);
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
      });
      if (error) throw error;
      const msg = `تم إرسال رابط تعيين/تغيير كلمة المرور إلى بريدك (${cleanEmail}). راجع البريد الوارد أو الـ Spam.`;
      setAuthError({ message: msg, isInfo: true });
      showToast(msg, 'success');
    } catch (err) {
      console.error(err);
      const mapped = mapSupabaseAuthError(err, false);
      showToast(mapped.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Google Sign In via Supabase OAuth
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          queryParams: {
            prompt: 'select_account'
          }
        }
      });
      if (error) throw error;
    } catch (err) {
      console.error('Supabase Google OAuth error:', err);
      const mapped = mapSupabaseAuthError(err, false);
      setAuthError(mapped);
      showToast(mapped.message, 'error');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4 relative overflow-hidden font-sans">
      
      {/* Animated Background Gradients & Glows */}
      <div className="absolute top-1/4 -right-24 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none animate-pulse duration-1000" />
      <div className="absolute bottom-1/4 -left-24 w-96 h-96 bg-purple-500/15 rounded-full blur-3xl pointer-events-none animate-pulse duration-700" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Dark / Light Toggle in corner */}
      <div className="absolute top-6 left-6 z-20">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-slate-300 hover:text-white transition backdrop-blur-md"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Card */}
      <div className="relative z-10 max-w-md w-full bg-slate-900/90 backdrop-blur-xl border border-slate-800/90 p-6 sm:p-8 rounded-3xl shadow-2xl animate-in zoom-in-95 duration-500">
        
        {/* Brand Logo & Headline */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-400 flex items-center justify-center text-white shadow-xl shadow-emerald-500/25 animate-bounce-slow">
            <Wallet className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            <span>رصيدي</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              بوابة الدخول الآمنة
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            سجل دخولك الآن لإدارة وتتبع دخلك الشهري، والطلاب، وجهات عملك
          </p>
        </div>

        {/* Feature Pills */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center">
            <GraduationCap className="w-4 h-4 text-purple-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-300 block font-bold">متابعة الطلاب</span>
          </div>
          <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center">
            <Building2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-300 block font-bold">دخل متعدد</span>
          </div>
          <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 text-center">
            <ShieldCheck className="w-4 h-4 text-teal-400 mx-auto mb-1" />
            <span className="text-[10px] text-slate-300 block font-bold">حماية RLS</span>
          </div>
        </div>

        {/* Tabs: Login vs Register */}
        <div className="flex bg-slate-800/80 p-1 rounded-2xl border border-slate-700/70 mb-5 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setAuthError(null);
            }}
            className={`flex-1 py-2 rounded-xl transition duration-200 ${
              !isRegister
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            تسجيل الدخول
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setAuthError(null);
            }}
            className={`flex-1 py-2 rounded-xl transition duration-200 ${
              isRegister
                ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            إنشاء حساب جديد
          </button>
        </div>

        {/* Google Sign-in via Supabase OAuth */}
        <div className="mb-4">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700 bg-slate-800/90 hover:bg-slate-800 text-xs font-bold text-white transition flex items-center justify-center gap-2.5 shadow disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>المتابعة عبر حساب Google</span>
          </button>

          <div className="relative text-center my-4">
            <span className="bg-slate-900 px-3 text-[10px] text-slate-500 relative z-10 font-bold">
              أو بالبريد وكلمة المرور
            </span>
            <div className="absolute inset-0 top-1/2 border-t border-slate-800" />
          </div>
        </div>

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  الاسم بالكامل <span className="text-emerald-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="مثال: أحمد محمد"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  الوظيفة / التخصص
                </label>
                <input
                  type="text"
                  placeholder="مثال: معلم فيزياء ومطور برمجيات"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 transition"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              البريد الإلكتروني <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                dir="ltr"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (authError) setAuthError(null);
                }}
                className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 transition text-left"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-300">
                كلمة المرور أو رمز الحماية (PIN) <span className="text-emerald-400">*</span>
              </label>
              {!isRegister && (
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  disabled={isLoading}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 hover:underline transition"
                >
                  نسيت كلمة المرور؟
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (authError) setAuthError(null);
                }}
                className="w-full pl-9 pr-9 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:ring-2 focus:ring-emerald-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                tabIndex={-1}
                title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Inline Actionable Error / Info Banner */}
          {authError && (
            <div
              className={`p-3 rounded-2xl border text-xs space-y-2 animate-in fade-in duration-200 ${
                authError.isInfo
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${authError.isInfo ? 'text-emerald-400' : 'text-rose-400'}`} />
                <p className="leading-relaxed text-[11px]">{authError.message}</p>
              </div>
              {(authError.suggestRegister || authError.canReset || authError.canResendConfirm) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {authError.suggestRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegister(true);
                        setAuthError(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition flex items-center gap-1"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>إنشاء حساب جديد بهذا البريد</span>
                    </button>
                  )}
                  {authError.canResendConfirm && (
                    <button
                      type="button"
                      onClick={handleResendConfirmation}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>إعادة إرسال رابط التفعيل</span>
                    </button>
                  )}
                  {authError.canReset && (
                    <button
                      type="button"
                      onClick={handlePasswordReset}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[11px] font-bold transition flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>تعيين / استعادة كلمة المرور</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-bold shadow-lg shadow-emerald-500/25 transition flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50"
            >
              {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              <span>{isLoading ? 'جارٍ التحقق...' : (isRegister ? 'إنشاء الحساب والدخول' : 'تسجيل الدخول الآن')}</span>
            </button>
          </div>

          {/* Offline / Local fallback access (strictly device-local, zero cloud mixing) */}
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                const localUser = {
                  name: 'حساب محلي',
                  role: 'معلم ومحاضر',
                  email: 'local@device.app',
                  avatar: 'م',
                  isCloud: false,
                  isLocalOnly: true,
                  createdAt: new Date().toISOString()
                };
                showToast('تم الدخول بالحساب المحلي (البيانات محفوظة على هذا الجهاز فقط).', 'success');
                onLoginSuccess(localUser, null);
              }}
              className="text-[11px] text-slate-400 hover:text-emerald-400 transition underline underline-offset-4"
            >
              المتابعة بحساب محلي على هذا الجهاز فقط (دون مزامنة سحابية)
            </button>
          </div>

        </form>

      </div>

      <footer className="mt-8 text-center text-xs text-slate-500 space-y-1">
        <p>تطبيق رصيدي • محمي بتشفير Supabase Auth & RLS</p>
        <p className="text-[11px] text-slate-400">
          تم التطوير بواسطة{' '}
          <span className="font-bold text-emerald-400" dir="ltr">
            Eng/Galal Elaasar
          </span>
        </p>
      </footer>

    </div>
  );
}
