import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, User, ArrowLeft, ShieldCheck, UserPlus, Database, Fingerprint } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import Logo from './Logo';

interface LoginViewProps {
  onLogin: (role: 'user' | 'admin', userName: string) => void;
}

export default function LoginView({ onLogin }: LoginViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);

  useEffect(() => {
    checkDatabaseConnection();
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const result = await NativeBiometric.isAvailable();
      if (result.isAvailable) {
        setIsBiometricAvailable(true);
      }
    } catch (error) {
      console.error("Biometric not available", error);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      const verified = await NativeBiometric.verifyIdentity({
        reason: "تسجيل الدخول باستخدام البصمة",
        title: "تسجيل الدخول",
        subtitle: "استخدم البصمة للوصول إلى حسابك",
        description: "يرجى وضع إصبعك على مستشعر البصمة",
      });
      
      if (verified) {
        // For demo purposes, we log in as admin if biometric succeeds.
        onLogin('admin', 'المشرف العام');
      }
    } catch (error) {
      console.error("Biometric verification failed", error);
      setError("فشل التحقق من البصمة أو تم الإلغاء");
    }
  };

  const checkDatabaseConnection = async () => {
    try {
      const { error } = await supabase.from('app_users').select('id').limit(1);
      if (error && error.code === '42P01') {
        setDbStatus('error');
      } else {
        setDbStatus('connected');
      }
    } catch (err) {
      setDbStatus('error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      if (isLogin) {
        if (account === '774655282' && password === '14471447') {
          onLogin('admin', 'المشرف العام');
          setIsLoading(false);
          return;
        }

        if (dbStatus === 'error') {
          setError('قاعدة البيانات غير جاهزة. يرجى إنشاء جدول app_users في Supabase أولاً.');
          setIsLoading(false);
          return;
        }

        const { data, error: fetchError } = await supabase
          .from('app_users')
          .select('*')
          .eq('account_number', account)
          .eq('password', password)
          .single();

        if (fetchError || !data) {
          setError('رقم الحساب أو كلمة المرور غير صحيحة');
        } else if (data.status === 'pending') {
          setError('حسابك قيد المراجعة من قبل الإدارة. يرجى الانتظار.');
        } else if (data.status === 'rejected') {
          setError('عذراً، تم رفض طلب تسجيلك من قبل الإدارة.');
        } else if (data.status === 'approved') {
          onLogin('user', data.full_name);
        }
      } else {
        if (!fullName || !account || !password) {
          setError('يرجى تعبئة جميع الحقول');
          setIsLoading(false);
          return;
        }

        if (dbStatus === 'error') {
          setError('قاعدة البيانات غير جاهزة. يرجى إنشاء جدول app_users في Supabase أولاً.');
          setIsLoading(false);
          return;
        }

        const { error: insertError } = await supabase
          .from('app_users')
          .insert([
            { 
              full_name: fullName, 
              account_number: account, 
              password: password, 
              status: 'pending',
              role: 'user'
            }
          ]);

        if (insertError) {
          if (insertError.code === '23505') {
            setError('رقم الحساب أو الجوال مسجل مسبقاً في النظام');
          } else {
            setError(`خطأ في التسجيل: ${insertError.message || insertError.details || 'يرجى التأكد من إعدادات Supabase'}`);
            console.error("Supabase Insert Error:", insertError);
          }
        } else {
          setSuccessMsg('تم إرسال طلب التسجيل بنجاح! يرجى الانتظار حتى يوافق المشرف.');
          setIsLogin(true);
          setAccount('');
          setPassword('');
          setFullName('');
        }
      }
    } catch (err: any) {
      setError(`حدث خطأ غير متوقع: ${err.message || 'فشل الاتصال بقاعدة البيانات'}`);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 relative overflow-hidden bg-slate-50 font-sans selection:bg-indigo-500/30" dir="rtl">
      {/* Modern Ambient Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] max-w-[600px] max-h-[600px] rounded-full bg-indigo-400/20 blur-[100px] mix-blend-multiply pointer-events-none"></div>
      <div className="absolute top-[20%] right-[-10%] w-[60vw] h-[60vw] max-w-[700px] max-h-[700px] rounded-full bg-violet-400/20 blur-[120px] mix-blend-multiply pointer-events-none"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-[70vw] h-[70vw] max-w-[800px] max-h-[800px] rounded-full bg-fuchsia-400/20 blur-[120px] mix-blend-multiply pointer-events-none"></div>
      
      {/* Subtle Grid Overlay */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.02] mix-blend-overlay pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
        className="relative w-full max-w-md bg-white/80 backdrop-blur-2xl border border-white shadow-[0_8px_32px_rgba(0,0,0,0.06)] rounded-[2.5rem] p-8 sm:p-10 z-10"
      >
        {/* Logo & Header */}
        <div className="flex flex-col items-center mb-10">
          <motion.div 
            initial={{ rotate: -10, scale: 0.9 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-16 h-16 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-500/20 mb-5"
          >
            <Logo className="w-10 h-10 text-white" />
          </motion.div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">بنك المستقبل</h2>
          <p className="text-slate-500 text-sm text-center max-w-[260px]">
            {isLogin ? 'أهلاً بك مجدداً، سجل دخولك للوصول إلى حسابك' : 'ابدأ رحلتك المالية الذكية معنا اليوم'}
          </p>
        </div>

        {/* Database Status */}
        <AnimatePresence>
          {dbStatus === 'error' && (
            <motion.div 
              initial={{ opacity: 0, height: 0, marginBottom: 0 }}
              animate={{ opacity: 1, height: 'auto', marginBottom: 24 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="bg-rose-50/80 backdrop-blur-sm border border-rose-100 rounded-2xl p-4 text-sm text-rose-800 overflow-hidden"
            >
              <div className="flex items-center gap-2 font-bold mb-2">
                <Database className="w-5 h-5" />
                تنبيه النظام
              </div>
              <p className="mb-3 text-rose-700/80">جدول المستخدمين غير متوفر. يرجى تنفيذ الاستعلام التالي في قاعدة البيانات:</p>
              <div className="bg-white/60 p-3 rounded-xl text-left font-mono text-[10px] overflow-x-auto border border-rose-100 shadow-sm" dir="ltr">
                CREATE TABLE app_users (<br/>
                &nbsp;&nbsp;id UUID DEFAULT gen_random_uuid() PRIMARY KEY,<br/>
                &nbsp;&nbsp;full_name TEXT NOT NULL,<br/>
                &nbsp;&nbsp;account_number TEXT UNIQUE NOT NULL,<br/>
                &nbsp;&nbsp;password TEXT NOT NULL,<br/>
                &nbsp;&nbsp;status TEXT DEFAULT 'pending',<br/>
                &nbsp;&nbsp;role TEXT DEFAULT 'user',<br/>
                &nbsp;&nbsp;created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()<br/>
                );
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modern Segmented Control */}
        <div className="relative flex p-1.5 bg-slate-900/5 rounded-2xl mb-8">
          <button
            onClick={() => { setIsLogin(true); setError(''); setSuccessMsg(''); }}
            className={`relative flex-1 py-3 text-sm font-bold rounded-xl transition-colors z-10 ${isLogin ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            تسجيل الدخول
          </button>
          <button
            onClick={() => { setIsLogin(false); setError(''); setSuccessMsg(''); }}
            className={`relative flex-1 py-3 text-sm font-bold rounded-xl transition-colors z-10 ${!isLogin ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            حساب جديد
          </button>
          {/* Sliding Pill */}
          <div 
            className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] bg-white rounded-xl shadow-sm transition-transform duration-400 ease-out ${isLogin ? 'translate-x-0 right-1.5' : '-translate-x-full right-[calc(50%+4.5px)]'}`}
          />
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                className="bg-rose-50 text-rose-600 p-4 rounded-2xl text-sm font-medium flex items-start gap-3 border border-rose-100/50"
              >
                <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="break-words leading-relaxed">{error}</span>
              </motion.div>
            )}
            
            {successMsg && (
              <motion.div 
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                className="bg-emerald-50 text-emerald-700 p-4 rounded-2xl text-sm font-medium flex items-center gap-3 border border-emerald-100/50"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span className="leading-relaxed">{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <div className="relative group">
                  <div className="absolute inset-y-0 right-0 pl-4 pr-4 flex items-center pointer-events-none">
                    <UserPlus className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                  </div>
                  <input
                    id="fullName"
                    type="text"
                    required={!isLogin}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="appearance-none block w-full pr-12 pl-4 py-4 bg-slate-50/50 border border-slate-200/60 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all shadow-sm"
                    placeholder="الاسم الرباعي"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative group">
            <div className="absolute inset-y-0 right-0 pl-4 pr-4 flex items-center pointer-events-none">
              <User className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              id="account"
              type="text"
              required
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="appearance-none block w-full pr-12 pl-4 py-4 bg-slate-50/50 border border-slate-200/60 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all shadow-sm font-mono"
              placeholder="رقم الحساب أو الجوال"
              dir="ltr"
            />
          </div>

          <div className="relative group">
            <div className="absolute inset-y-0 right-0 pl-4 pr-4 flex items-center pointer-events-none">
              <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="appearance-none block w-full pr-12 pl-4 py-4 bg-slate-50/50 border border-slate-200/60 rounded-2xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all shadow-sm font-mono tracking-widest"
              placeholder="كلمة المرور"
              dir="ltr"
            />
          </div>

          {isLogin && (
            <div className="flex items-center justify-between pt-1 px-1">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="remember-me" className="mr-2 block text-sm text-slate-600 cursor-pointer select-none">
                  تذكرني
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-indigo-600 hover:text-indigo-700 transition-colors">
                  نسيت كلمة المرور؟
                </a>
              </div>
            </div>
          )}

          <div className="pt-4 flex gap-3">
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="flex-1 flex justify-center items-center gap-2 py-4 px-4 rounded-2xl shadow-lg shadow-indigo-500/25 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all disabled:opacity-70 disabled:shadow-none"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  جاري المعالجة...
                </span>
              ) : (
                <>
                  {isLogin ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
                  <ArrowLeft className="w-5 h-5" />
                </>
              )}
            </motion.button>

            {isLogin && isBiometricAvailable && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={handleBiometricLogin}
                className="flex items-center justify-center p-4 bg-white border-2 border-indigo-100 rounded-2xl text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 transition-all shadow-sm"
                title="تسجيل الدخول بالبصمة"
              >
                <Fingerprint className="w-6 h-6" />
              </motion.button>
            )}
          </div>
        </form>

        {/* Developer Footer */}
        <div className="mt-10 pt-6 border-t border-slate-200/60">
          <div className="flex flex-col items-center justify-center gap-1">
            <span className="text-sm text-slate-500 font-medium">تطوير شركة الصرم للبرمجيات</span>
            <span className="text-sm text-indigo-600 font-bold font-mono" dir="ltr">774655282</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
