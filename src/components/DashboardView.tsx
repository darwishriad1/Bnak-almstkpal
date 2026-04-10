import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet, 
  ArrowRightLeft, 
  SmartphoneNfc, 
  ShoppingCart, 
  Car, 
  Receipt, 
  CreditCard, 
  ClipboardList, 
  TrendingUp, 
  Landmark, 
  QrCode, 
  Copy, 
  RefreshCw, 
  Eye, 
  EyeOff,
  User,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
  Bell,
  X,
  Info,
  ShieldAlert
} from 'lucide-react';
import { ViewType } from '../App';
import { supabase } from '../lib/supabase';
import TransferModal from './TransferModal';
import { useBalances } from '../context/BalanceContext';

interface DashboardViewProps {
  onNavigate: (view: ViewType) => void;
  userName?: string;
  isAdmin?: boolean;
}

export default function DashboardView({ onNavigate, userName = 'مستخدم', isAdmin = false }: DashboardViewProps) {
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const { balances } = useBalances();
  const [isLoading, setIsLoading] = useState(true);
  const [showBalance, setShowBalance] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [userData, setUserData] = useState<{ full_name: string, account_number: string } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([
    { id: 'sys-1', title: 'تحديث النظام', message: 'سيتم تحديث النظام يوم الجمعة القادم من الساعة 2 صباحاً حتى 4 صباحاً. قد تتأثر بعض الخدمات.', time: 'منذ ساعتين', type: 'info', read: false },
    { id: 'sys-2', title: 'تسجيل دخول جديد', message: 'تم تسجيل دخول لحسابك من جهاز جديد. إذا لم تكن أنت، يرجى تغيير كلمة المرور فوراً.', time: 'أمس', type: 'security', read: true },
  ]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        // Fetch user data
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from('app_users')
            .select('full_name, account_number')
            .eq('id', user.id)
            .single();
          
          if (profile) {
            setUserData(profile);
          }
        }

        // Fetch transactions
        const { data: transactionsData, error } = await supabase
          .from('transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);

        if (!error && transactionsData) {
          setRecentTransactions(transactionsData.slice(0, 5));
          
          // Map transactions to notifications
          const txNotifications = transactionsData.map(tx => ({
            id: tx.id,
            title: tx.type === 'income' ? 'إيداع جديد' : 'عملية سحب/تحويل',
            message: `تم ${tx.type === 'income' ? 'إيداع' : 'خصم'} مبلغ ${Math.abs(tx.amount).toLocaleString('en-US')} ${tx.currency || 'YER'} - ${tx.title}`,
            time: new Date(tx.created_at).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' }),
            type: 'transaction',
            read: true // Mark old ones as read
          }));
          
          setNotifications(prev => {
            // Keep system notifications and add transaction notifications
            const sysNotifs = prev.filter(n => n.id.toString().startsWith('sys-'));
            return [...sysNotifs, ...txNotifications];
          });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('dashboard_transactions')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions' }, (payload) => {
        const newTx = payload.new as any;
        
        // Add new notification
        const newNotif = {
          id: newTx.id,
          title: newTx.type === 'income' ? 'إيداع جديد' : 'عملية سحب/تحويل',
          message: `تم ${newTx.type === 'income' ? 'إيداع' : 'خصم'} مبلغ ${Math.abs(newTx.amount).toLocaleString('en-US')} ${newTx.currency || 'YER'} - ${newTx.title}`,
          time: 'الآن',
          type: 'transaction',
          read: false
        };
        
        setNotifications(prev => [newNotif, ...prev]);

        // Re-fetch transactions on change
        supabase
          .from('transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5)
          .then(({ data, error }) => {
            if (!error && data) {
              setRecentTransactions(data);
            }
          });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const quickActions = [
    { name: 'تحويل', icon: ArrowUpRight, id: 'transfers', color: 'bg-slate-900 text-white', action: () => setIsTransferModalOpen(true) },
    { name: 'إضافة مال', icon: Plus, id: 'dashboard', color: 'bg-white text-slate-900 border border-slate-200' },
    { name: 'فواتير', icon: Receipt, id: 'payments', color: 'bg-white text-slate-900 border border-slate-200' },
    { name: 'المزيد', icon: Search, id: 'dashboard', color: 'bg-slate-100 text-slate-600' },
  ];

  const allServices = [
    ...(isAdmin ? [{ name: 'الإدارة', icon: ShieldAlert, id: 'admin' }] : []),
    { name: 'التحويلات', icon: ArrowRightLeft, id: 'transfers' },
    { name: 'الحسابات', icon: Landmark, id: 'accounts' },
    { name: 'مصارفة', icon: SmartphoneNfc, id: 'exchange' },
    { name: 'تسوق', icon: ShoppingCart, id: 'ecommerce' },
    { name: 'تمويل', icon: Car, id: 'finance' },
    { name: 'بطاقات', icon: CreditCard, id: 'cards' },
    { name: 'إستبيان', icon: ClipboardList, id: 'survey' },
    { name: 'تقارير', icon: TrendingUp, id: 'reports' },
    { name: 'ATM', icon: Wallet, id: 'atm' },
  ];

  const currencyCards = [
    { currency: 'YER', name: 'ريال يمني', color: 'bg-slate-900', shadow: 'shadow-slate-900/20', accent: 'bg-amber-500/10' },
    { currency: 'USD', name: 'دولار أمريكي', color: 'bg-blue-900', shadow: 'shadow-blue-900/20', accent: 'bg-blue-400/10' },
    { currency: 'SAR', name: 'ريال سعودي', color: 'bg-emerald-900', shadow: 'shadow-emerald-900/20', accent: 'bg-emerald-400/10' },
    { currency: 'EUR', name: 'يورو', color: 'bg-indigo-900', shadow: 'shadow-indigo-900/20', accent: 'bg-indigo-400/10' },
    { currency: 'AED', name: 'درهم إماراتي', color: 'bg-teal-900', shadow: 'shadow-teal-900/20', accent: 'bg-teal-400/10' },
    { currency: 'EGP', name: 'جنيه مصري', color: 'bg-rose-900', shadow: 'shadow-rose-900/20', accent: 'bg-rose-400/10' },
  ];

  const handleOpenNotifications = () => {
    setShowNotifications(true);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-md mx-auto min-h-screen bg-slate-50 relative"
    >
      {/* Transfer Modal */}
      <TransferModal 
        isOpen={isTransferModalOpen} 
        onClose={() => setIsTransferModalOpen(false)} 
        onSuccess={() => {
          // Refresh data if needed
        }}
      />

      {/* Native-feeling Mobile Header */}
      <div className="md:hidden flex items-center justify-between px-6 pt-8 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden border border-slate-300 shadow-sm">
            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userName}`} alt="User" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">مرحباً بك</p>
            <p className="text-sm font-bold text-slate-900">{userName}</p>
          </div>
        </div>
        <button 
          onClick={handleOpenNotifications}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 relative shadow-sm hover:bg-slate-50 transition-colors"
        >
          <Bell className="w-5 h-5" />
          {notifications.filter(n => !n.read).length > 0 && (
            <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
          )}
        </button>
      </div>

      {/* Premium Balance Cards - Horizontal Scroll */}
      <div className="mb-6 mt-2 md:mt-0 overflow-x-auto hide-scrollbar flex gap-3 px-6 snap-x">
        {currencyCards.map((card, idx) => (
          <div key={idx} className={`min-w-[75%] md:min-w-[280px] snap-center ${card.color} rounded-3xl p-5 shadow-xl ${card.shadow} relative overflow-hidden`}>
            {/* Decorative elements */}
            <div className={`absolute top-0 right-0 w-48 h-48 ${card.accent} rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none`}></div>
            
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-2.5 py-1 rounded-full">
                  <span className="text-white/80 text-[10px] font-medium">{card.name}</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setShowBalance(!showBalance)} className="text-white/70 hover:text-white transition-colors">
                    {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div className="mb-1">
                <p className="text-white/60 text-xs mb-0.5">الرصيد المتاح</p>
                <div className="flex items-baseline gap-1.5">
                  <h1 className="text-2xl font-bold text-white tracking-tight">
                    {showBalance ? balances[card.currency as keyof typeof balances].toLocaleString('en-US', { minimumFractionDigits: 2 }) : '••••••'}
                  </h1>
                  <span className="text-sm text-white/60 font-medium">{card.currency}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4">
                <span className="font-mono text-xs text-white/50 tracking-widest">{userData?.account_number || '4393 •••• •••• 3959'}</span>
                <button className="text-white/40 hover:text-white transition-colors ml-auto">
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions (4 Core Buttons) */}
      <div className="px-6 mb-8">
        <div className="flex justify-between items-center gap-4">
          {quickActions.map((action, index) => (
            <button 
              key={index}
              onClick={() => action.action ? action.action() : onNavigate(action.id as ViewType)}
              className="flex flex-col items-center gap-2 flex-1 group"
            >
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm transition-transform active:scale-95 group-hover:-translate-y-1 ${action.color}`}>
                <action.icon className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-slate-700">{action.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid Services */}
      <div className="mb-8">
        <div className="px-6 mb-3 flex justify-between items-center">
          <h2 className="text-sm font-bold text-slate-900">الخدمات الإضافية</h2>
        </div>
        <div className="grid grid-cols-4 gap-3 px-6 pb-4">
          {allServices.map((service, index) => (
            <button 
              key={index}
              onClick={() => onNavigate(service.id as ViewType)}
              className="flex flex-col items-center justify-center h-20 bg-white rounded-2xl border border-slate-100 shadow-sm active:scale-95 hover:border-slate-300 transition-all"
            >
              <service.icon className="w-6 h-6 text-slate-700 mb-2" />
              <span className="text-[10px] font-bold text-slate-600">{service.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-t-[2.5rem] p-6 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] min-h-[400px]">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-900">أحدث المعاملات</h2>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onNavigate('transactions')}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors bg-slate-50 px-3 py-1.5 rounded-full"
            >
              عرض الكل
            </button>
            <button 
              onClick={() => onNavigate('transactions')}
              className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin mb-4"></div>
              <p className="text-slate-500 text-sm font-medium">جاري تحديث البيانات...</p>
            </div>
          ) : recentTransactions.length > 0 ? (
            recentTransactions.map((tx, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer group">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                    tx.type === 'income' ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' : 'bg-slate-100 text-slate-700 group-hover:bg-slate-200'
                  }`}>
                    {tx.type === 'income' ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm mb-0.5">{tx.title || (tx.type === 'expense' ? 'سحب نقدي' : 'إيداع نقدي')}</p>
                    <p className="text-xs text-slate-500 font-medium">{new Date(tx.created_at).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}</p>
                  </div>
                </div>
                <div className={`font-bold text-base flex items-center gap-1 ${tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  <span dir="ltr">{tx.type === 'income' ? '+' : '-'}{Math.abs(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  <span className="text-xs">{tx.currency || 'YER'}</span>
                </div>
              </div>
            ))
          ) : (
            // Fallback mock data if no transactions
            <>
              <div className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-slate-100 text-slate-700 group-hover:bg-slate-200 transition-colors">
                    <ArrowUpRight className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm mb-0.5">تحويل إلى درويش رياض</p>
                    <p className="text-xs text-slate-500 font-medium">اليوم، 10:30 ص</p>
                  </div>
                </div>
                <div className="font-bold text-base text-slate-900">
                  -40,000.00
                </div>
              </div>
              <div className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                    <ArrowDownLeft className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm mb-0.5">إيداع راتب</p>
                    <p className="text-xs text-slate-500 font-medium">أمس، 08:00 ص</p>
                  </div>
                </div>
                <div className="font-bold text-base text-emerald-600">
                  +125,000.00
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      
      {/* Notification Center (Bottom Sheet) */}
      <AnimatePresence>
        {showNotifications && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotifications(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md h-[85vh] bg-white rounded-t-[2rem] z-50 flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                <h2 className="text-xl font-bold text-slate-900">الإشعارات</h2>
                <button 
                  onClick={() => setShowNotifications(false)} 
                  className="w-8 h-8 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center hover:bg-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 hide-scrollbar">
                {notifications.map(notif => (
                  <div key={notif.id} className={`p-4 rounded-2xl border ${notif.read ? 'bg-white border-slate-100' : 'bg-amber-50 border-amber-100'} flex gap-4`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      notif.type === 'security' ? 'bg-rose-100 text-rose-600' :
                      notif.type === 'transaction' ? 'bg-emerald-100 text-emerald-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      {notif.type === 'security' ? <ShieldAlert className="w-5 h-5" /> :
                       notif.type === 'transaction' ? <ArrowDownLeft className="w-5 h-5" /> :
                       <Info className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-bold text-slate-900 text-sm">{notif.title}</h3>
                        <span className="text-[10px] text-slate-500 font-medium whitespace-nowrap mr-2">{notif.time}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add global styles for hiding scrollbar */}
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />
    </motion.div>
  );
}
