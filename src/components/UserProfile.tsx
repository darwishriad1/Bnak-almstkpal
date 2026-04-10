import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { User, Camera, Save, Loader2, ShieldCheck, CreditCard, Bell, LogOut, ChevronLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface UserProfileProps {
  userName: string;
  setUserName: (name: string) => void;
  onLogout: () => void;
}

export default function UserProfile({ userName, setUserName, onLogout }: UserProfileProps) {
  const [fullName, setFullName] = useState(userName);
  const [accountNumber, setAccountNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [avatarSeed, setAvatarSeed] = useState(userName);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          const { data, error } = await supabase
            .from('app_users')
            .select('full_name, account_number')
            .eq('id', user.id)
            .single();

          if (data) {
            setFullName(data.full_name);
            setAccountNumber(data.account_number);
            
            // Load custom avatar seed from local storage if exists
            const savedAvatar = localStorage.getItem(`avatar_${user.id}`);
            if (savedAvatar) {
              setAvatarSeed(savedAvatar);
            } else {
              setAvatarSeed(data.full_name);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSave = async () => {
    if (!fullName.trim()) {
      setMessage({ type: 'error', text: 'الرجاء إدخال الاسم' });
      return;
    }

    setIsSaving(true);
    setMessage({ type: '', text: '' });

    try {
      if (userId) {
        const { error } = await supabase
          .from('app_users')
          .update({ full_name: fullName })
          .eq('id', userId);

        if (error) throw error;

        // Save custom avatar seed
        localStorage.setItem(`avatar_${userId}`, avatarSeed);
        
        setUserName(fullName);
        setMessage({ type: 'success', text: 'تم حفظ التغييرات بنجاح' });
        
        setTimeout(() => setMessage({ type: '', text: '' }), 3000);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage({ type: 'error', text: 'حدث خطأ أثناء حفظ التغييرات' });
    } finally {
      setIsSaving(false);
    }
  };

  const generateNewAvatar = () => {
    const randomSeed = Math.random().toString(36).substring(7);
    setAvatarSeed(randomSeed);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-slate-400 mb-4" />
        <p className="text-slate-500">جاري تحميل البيانات...</p>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-6 pb-24 md:pb-6"
    >
      <h1 className="text-2xl font-bold text-slate-900 mb-6 px-6 md:px-0">إعدادات الحساب</h1>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 mx-4 md:mx-0">
        {/* Profile Picture Section */}
        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-4 group">
            <div className="w-32 h-32 rounded-full bg-slate-100 border-4 border-white shadow-lg overflow-hidden">
              <img 
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`} 
                alt="Profile" 
                className="w-full h-full object-cover"
              />
            </div>
            <button 
              onClick={generateNewAvatar}
              className="absolute bottom-0 right-0 w-10 h-10 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-slate-800 transition-colors border-2 border-white"
              title="تغيير الصورة"
            >
              <Camera className="w-5 h-5" />
            </button>
          </div>
          <p className="text-sm text-slate-500">اضغط على أيقونة الكاميرا لتغيير الصورة</p>
        </div>

        {message.text && (
          <div className={`mb-6 p-4 rounded-2xl text-sm font-bold ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
            {message.text}
          </div>
        )}

        {/* Form Fields */}
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">الاسم الكامل</label>
            <div className="relative">
              <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-4 pr-12 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-slate-900 transition-all outline-none font-bold text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">رقم الحساب</label>
            <div className="relative">
              <CreditCard className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                value={accountNumber}
                disabled
                className="w-full pl-4 pr-12 py-4 bg-slate-100 border-2 border-transparent rounded-2xl text-slate-500 font-mono outline-none cursor-not-allowed"
                dir="ltr"
              />
            </div>
            <p className="text-xs text-slate-400 mt-2">لا يمكن تغيير رقم الحساب</p>
          </div>

          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-colors mt-8 shadow-lg shadow-slate-900/20"
          >
            {isSaving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>حفظ التغييرات</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Settings Menu */}
      <div className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 mx-4 md:mx-0">
        <div className="divide-y divide-slate-100">
          <button className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <span className="font-bold text-slate-700">الأمان والخصوصية</span>
            </div>
            <ChevronLeft className="w-5 h-5 text-slate-400" />
          </button>
          <button className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <span className="font-bold text-slate-700">إعدادات الإشعارات</span>
            </div>
            <ChevronLeft className="w-5 h-5 text-slate-400" />
          </button>
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-between p-5 hover:bg-rose-50 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 group-hover:bg-rose-100 flex items-center justify-center transition-colors">
                <LogOut className="w-5 h-5" />
              </div>
              <span className="font-bold text-rose-600">تسجيل الخروج</span>
            </div>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
