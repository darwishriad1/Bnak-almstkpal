import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, X, Clock, ShieldCheck, UserCheck, UserX, Search, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AppUser {
  id: string;
  full_name: string;
  account_number: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export default function AdminRequestsView() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchUsers();

    // إعداد Realtime للاستماع للتغييرات في جدول المستخدمين
    const subscription = supabase
      .channel('app_users_requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, () => {
        fetchUsers();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('app_users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching users:', error);
      } else if (data) {
        setUsers(data);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: 'approved' | 'rejected') => {
    if (newStatus === 'rejected' && !window.confirm('هل أنت متأكد من رفض هذا الطلب؟')) return;
    
    try {
      const { error } = await supabase
        .from('app_users')
        .update({ status: newStatus })
        .eq('id', id);
      
      if (error) throw error;
      
      // تحديث الحالة محلياً لتجربة مستخدم أسرع
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: newStatus } : u));
    } catch (err) {
      console.error('Error updating user status:', err);
      alert('حدث خطأ أثناء تحديث حالة المستخدم');
    }
  };

  const filteredUsers = users.filter(u => 
    u.status === filter && 
    (u.full_name.includes(searchQuery) || u.account_number.includes(searchQuery))
  );

  const pendingCount = users.filter(u => u.status === 'pending').length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-blue-600" />
            إدارة طلبات الانضمام
          </h1>
          <p className="text-slate-500 mt-1">مراجعة والموافقة على حسابات المستخدمين الجدد</p>
        </div>
        
        <div className="relative w-full md:w-64">
          <Search className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="بحث بالاسم أو رقم الحساب..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b border-slate-100">
          <button
            onClick={() => setFilter('pending')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${filter === 'pending' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Clock className="w-4 h-4" />
            طلبات معلقة
            {pendingCount > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 rounded-full ml-1">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilter('approved')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${filter === 'approved' ? 'bg-emerald-50 text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <UserCheck className="w-4 h-4" />
            حسابات مقبولة
          </button>
          <button
            onClick={() => setFilter('rejected')}
            className={`flex-1 py-4 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${filter === 'rejected' ? 'bg-rose-50 text-rose-600 border-b-2 border-rose-600' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <UserX className="w-4 h-4" />
            حسابات مرفوضة
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
              <p className="text-slate-500">جاري تحميل البيانات...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
              <ShieldCheck className="w-16 h-16 mb-4 text-slate-300" />
              <p className="text-lg font-medium text-slate-500">لا توجد سجلات مطابقة</p>
              <p className="text-sm mt-1">لم يتم العثور على مستخدمين في هذا القسم.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredUsers.map((user) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  key={user.id} 
                  className="bg-slate-50 rounded-2xl p-5 border border-slate-100 hover:border-blue-200 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg shrink-0 ${
                        user.status === 'pending' ? 'bg-amber-100 text-amber-600' :
                        user.status === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                        'bg-rose-100 text-rose-600'
                      }`}>
                        {user.full_name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 line-clamp-1">{user.full_name}</h3>
                        <p className="text-sm text-slate-500 font-mono mt-0.5" dir="ltr">{user.account_number}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-xs text-slate-400 mb-4 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    تاريخ الطلب: {new Date(user.created_at).toLocaleDateString('ar-SA')}
                  </div>

                  {user.status === 'pending' ? (
                    <div className="flex items-center gap-2 pt-4 border-t border-slate-200">
                      <button 
                        onClick={() => handleStatusChange(user.id, 'approved')}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold transition-colors"
                      >
                        <Check className="w-4 h-4" />
                        قبول
                      </button>
                      <button 
                        onClick={() => handleStatusChange(user.id, 'rejected')}
                        className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl text-sm font-bold transition-colors"
                      >
                        <X className="w-4 h-4" />
                        رفض
                      </button>
                    </div>
                  ) : (
                    <div className={`pt-4 border-t border-slate-200 flex items-center justify-center gap-2 text-sm font-bold ${
                      user.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {user.status === 'approved' ? (
                        <><UserCheck className="w-5 h-5" /> تمت الموافقة على الحساب</>
                      ) : (
                        <><UserX className="w-5 h-5" /> تم رفض الحساب</>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
