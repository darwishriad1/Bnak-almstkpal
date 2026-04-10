import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, UserPlus, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'request' | 'info' | 'income' | 'expense';
}

export default function RealtimeNotifications({ isAdmin }: { isAdmin: boolean }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    // 1. Listen for new user registrations (Admin only)
    let adminSubscription: any;
    if (isAdmin) {
      adminSubscription = supabase
        .channel('admin_notifications')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'app_users' },
          (payload) => {
            const newUser = payload.new as any;
            
            const newNotification: Notification = {
              id: Math.random().toString(36).substring(7),
              title: 'طلب انضمام جديد',
              message: `قام ${newUser.full_name} بتقديم طلب لفتح حساب جديد.`,
              type: 'request'
            };

            setNotifications(prev => [newNotification, ...prev]);

            setTimeout(() => {
              setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
            }, 5000);
          }
        )
        .subscribe();
    }

    // 2. Listen for new transactions (All users)
    const txSubscription = supabase
      .channel('user_transactions_notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'transactions' },
        (payload) => {
          const newTx = payload.new as any;
          
          const newNotification: Notification = {
            id: Math.random().toString(36).substring(7),
            title: newTx.type === 'income' ? 'إيداع جديد' : 'عملية سحب/تحويل',
            message: `تم ${newTx.type === 'income' ? 'إيداع' : 'خصم'} مبلغ ${Math.abs(newTx.amount).toLocaleString('en-US')} ${newTx.currency || 'YER'} - ${newTx.title}`,
            type: newTx.type === 'income' ? 'income' : 'expense'
          };

          setNotifications(prev => [newNotification, ...prev]);

          // Auto-remove after 5 seconds
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== newNotification.id));
          }, 5000);
        }
      )
      .subscribe();

    return () => {
      if (adminSubscription) supabase.removeChannel(adminSubscription);
      supabase.removeChannel(txSubscription);
    };
  }, [isAdmin]);

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <div className="fixed top-4 left-4 z-[100] flex flex-col gap-3 w-80 pointer-events-none">
      <AnimatePresence>
        {notifications.map((notif) => (
          <motion.div
            key={notif.id}
            initial={{ opacity: 0, x: -50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -20, scale: 0.95 }}
            className="pointer-events-auto bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 flex gap-4 items-start"
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              notif.type === 'request' ? 'bg-blue-50 text-blue-600' :
              notif.type === 'income' ? 'bg-emerald-50 text-emerald-600' :
              'bg-slate-100 text-slate-700'
            }`}>
              {notif.type === 'request' && <UserPlus className="w-5 h-5" />}
              {notif.type === 'income' && <ArrowDownLeft className="w-5 h-5" />}
              {notif.type === 'expense' && <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-start">
                <h4 className="font-bold text-slate-900 text-sm">{notif.title}</h4>
                <button 
                  onClick={() => removeNotification(notif.id)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
              {notif.type === 'request' && (
                <div className="mt-3 flex gap-2">
                  <button className="text-[10px] font-bold bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
                    مراجعة الطلب
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
