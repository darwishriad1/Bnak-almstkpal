import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Activity, Database, ArrowUpRight, ArrowDownRight, Clock, ShieldCheck, LayoutDashboard, FileText, BarChart3, Search, UserCheck, RefreshCw, Save, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import AdminRequestsView from './AdminRequestsView';

type AdminTab = 'overview' | 'requests' | 'users' | 'reports' | 'currency';

export default function AdminView() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const fetchPendingCount = async () => {
      const { count } = await supabase
        .from('app_users')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (count !== null) setPendingCount(count);
    };
    
    fetchPendingCount();

    const subscription = supabase
      .channel('app_users_count')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, () => {
        fetchPendingCount();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  const tabs = [
    { id: 'overview', name: 'نظرة عامة', icon: LayoutDashboard, badge: 0 },
    { id: 'requests', name: 'طلبات الانضمام', icon: ShieldCheck, badge: pendingCount },
    { id: 'users', name: 'إدارة العملاء', icon: Users, badge: 0 },
    { id: 'currency', name: 'أسعار الصرف', icon: RefreshCw, badge: 0 },
    { id: 'reports', name: 'التقارير والكشوفات', icon: FileText, badge: 0 },
  ] as const;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header & Tabs */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 mb-6">
        <div className="flex items-center gap-3 mb-6 px-2">
          <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-amber-500">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">قسم الإدارة</h1>
            <p className="text-slate-500 text-sm">التحكم الكامل في النظام والعملاء والتقارير</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl text-sm font-bold transition-all ${
                activeTab === tab.id 
                  ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20' 
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-100'
              }`}
            >
              <div className="relative">
                <tab.icon className="w-6 h-6" />
                {tab.badge > 0 ? (
                  <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full border-2 border-white">
                    {tab.badge}
                  </span>
                ) : null}
              </div>
              <span className="text-center text-xs md:text-sm">{tab.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {activeTab === 'overview' && <OverviewTab pendingCount={pendingCount} />}
        {activeTab === 'requests' && <AdminRequestsView />}
        {activeTab === 'users' && <UsersTab />}
        {activeTab === 'currency' && <CurrencyTab />}
        {activeTab === 'reports' && <ReportsTab />}
      </motion.div>
    </div>
  );
}

// --- Sub Components ---

function CurrencyTab() {
  const [rates, setRates] = useState({
    YER: 1,
    USD: 530,
    SAR: 141
  });
  const [history, setHistory] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showSqlHelper, setShowSqlHelper] = useState(false);

  useEffect(() => {
    const fetchRatesAndHistory = async () => {
      try {
        const { data: ratesData, error: ratesError } = await supabase.from('settings').select('*').eq('key', 'exchange_rates').single();
        if (!ratesError && ratesData && ratesData.value) {
          setRates(ratesData.value);
        } else {
          const fallback = localStorage.getItem('exchange_rates_fallback');
          if (fallback) {
            setRates(JSON.parse(fallback));
          }
        }

        const { data: historyData, error: historyError } = await supabase.from('settings').select('*').eq('key', 'exchange_rates_history').single();
        if (!historyError && historyData && historyData.value) {
          setHistory(historyData.value);
        } else {
          const fallbackHistory = localStorage.getItem('exchange_rates_history_fallback');
          if (fallbackHistory) {
            setHistory(JSON.parse(fallbackHistory));
          }
        }
      } catch (err) {
        console.warn('Error fetching rates:', err);
      }
    };
    fetchRatesAndHistory();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const newHistoryEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        rates: { ...rates },
        updatedBy: 'مدير النظام'
      };
      
      const updatedHistory = [newHistoryEntry, ...history].slice(0, 20); // Keep last 20 changes

      const { error: ratesError } = await supabase
        .from('settings')
        .upsert({ key: 'exchange_rates', value: rates }, { onConflict: 'key' });

      if (ratesError) throw ratesError;

      const { error: historyError } = await supabase
        .from('settings')
        .upsert({ key: 'exchange_rates_history', value: updatedHistory }, { onConflict: 'key' });

      if (!historyError) {
        setHistory(updatedHistory);
        localStorage.setItem('exchange_rates_history_fallback', JSON.stringify(updatedHistory));
      }

      setMessage({ type: 'success', text: 'تم تحديث أسعار الصرف بنجاح وتطبيقها على جميع المستخدمين' });
      localStorage.setItem('exchange_rates_fallback', JSON.stringify(rates));
    } catch (err) {
      console.error('Error updating rates:', err);
      setMessage({ 
        type: 'error', 
        text: 'حدث خطأ أثناء التحديث. يرجى التأكد من وجود جدول settings في قاعدة البيانات (Key: string, Value: jsonb).' 
      });
      localStorage.setItem('exchange_rates_fallback', JSON.stringify(rates));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
          <RefreshCw className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">إدارة أسعار الصرف</h2>
          <p className="text-slate-500 text-sm">تحديد قيمة العملات مقابل الريال اليمني (YER)</p>
        </div>
      </div>

      {message.text && (
        <div className="space-y-4 mb-6">
          <div className={`p-4 rounded-2xl text-sm font-bold ${message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
            {message.text}
          </div>
          
          {message.type === 'error' && (
            <button 
              onClick={() => setShowSqlHelper(!showSqlHelper)}
              className="text-xs font-bold text-blue-600 underline px-2"
            >
              {showSqlHelper ? 'إخفاء تعليمات الحل' : 'كيف أقوم بإنشاء الجدول في Supabase؟'}
            </button>
          )}

          <AnimatePresence>
            {showSqlHelper && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-slate-900 rounded-2xl p-6 text-right overflow-hidden"
              >
                <p className="text-white text-xs mb-4 font-bold">انسخ الكود التالي وضعه في SQL Editor في لوحة تحكم Supabase:</p>
                <pre className="bg-black/50 p-4 rounded-xl text-[10px] text-emerald-400 font-mono overflow-x-auto text-left" dir="ltr">
{`-- إنشاء جدول الإعدادات
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- السماح للجميع بالقراءة
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read" ON settings FOR SELECT USING (true);
CREATE POLICY "Allow all for authenticated" ON settings FOR ALL USING (true);`}
                </pre>
                <p className="text-white/60 text-[10px] mt-4 leading-relaxed">
                  بعد تشغيل الكود أعلاه، ستتمكن من حفظ أسعار الصرف بشكل دائم وسيتعرف عليها جميع المستخدمين فوراً.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">الريال اليمني (YER)</label>
            <input 
              type="number" 
              value={rates.YER || ''}
              disabled
              className="w-full p-4 bg-slate-100 border-2 border-transparent rounded-2xl text-slate-500 font-bold outline-none cursor-not-allowed"
              dir="ltr"
            />
            <p className="text-[10px] text-slate-400 mt-1">العملة الأساسية (دائماً 1)</p>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">الدولار الأمريكي (USD)</label>
            <input 
              type="number" 
              step="0.01"
              value={rates.USD || ''}
              onChange={(e) => {
                const val = e.target.value;
                setRates({...rates, USD: val === '' ? 0 : parseFloat(val)});
              }}
              className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-slate-900 rounded-2xl text-slate-900 font-bold outline-none transition-all"
              dir="ltr"
              placeholder="مثلاً: 530"
            />
            <p className="text-[10px] text-slate-400 mt-1">سعر الدولار مقابل الريال اليمني</p>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-slate-700 mb-2">الريال السعودي (SAR)</label>
            <input 
              type="number" 
              step="0.01"
              value={rates.SAR || ''}
              onChange={(e) => {
                const val = e.target.value;
                setRates({...rates, SAR: val === '' ? 0 : parseFloat(val)});
              }}
              className="w-full p-4 bg-slate-50 border-2 border-transparent focus:border-slate-900 rounded-2xl text-slate-900 font-bold outline-none transition-all"
              dir="ltr"
              placeholder="مثلاً: 141"
            />
            <p className="text-[10px] text-slate-400 mt-1">سعر السعودي مقابل الريال اليمني</p>
          </div>
        </div>

        <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-blue-700 text-xs leading-relaxed">
          <strong>ملاحظة:</strong> تغيير هذه القيم سيؤثر فوراً على جميع عمليات المصارفة التي يقوم بها المستخدمون في التطبيق. يرجى التأكد من دقة الأسعار قبل الحفظ.
        </div>

        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-slate-900/20"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          <span>حفظ وتطبيق الأسعار</span>
        </button>
      </div>

      {/* History Section */}
      <div className="mt-12 pt-8 border-t border-slate-100">
        <div className="flex items-center gap-3 mb-6">
          <Clock className="w-5 h-5 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-800">سجل التغييرات</h3>
        </div>
        
        {history.length === 0 ? (
          <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">
            لا يوجد سجل تغييرات سابق
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((entry) => (
              <div key={entry.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-200 transition-colors">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-slate-800">{new Date(entry.date).toLocaleDateString('ar-SA')}</span>
                    <span className="text-sm text-slate-500">{new Date(entry.date).toLocaleTimeString('ar-SA')}</span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    بواسطة: {entry.updatedBy}
                  </div>
                </div>
                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl">
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 mb-1">USD</div>
                    <div className="font-bold text-slate-700" dir="ltr">{entry.rates.USD}</div>
                  </div>
                  <div className="w-px h-8 bg-slate-200"></div>
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 mb-1">SAR</div>
                    <div className="font-bold text-slate-700" dir="ltr">{entry.rates.SAR}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OverviewTab({ pendingCount }: { pendingCount: number }) {
  const stats = [
    { name: 'إجمالي العملاء', value: '12,450', change: '+12%', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'العمليات اليومية', value: '3,842', change: '+5.4%', icon: Activity, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { name: 'طلبات معلقة', value: pendingCount.toString(), change: 'تحديث مباشر', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { name: 'حالة النظام', value: 'مستقر', change: '99.9%', icon: Database, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className={`flex items-center gap-1 text-sm font-medium ${stat.change.startsWith('+') ? 'text-emerald-600' : stat.change.startsWith('-') ? 'text-rose-600' : 'text-slate-600'}`}>
                {stat.change.startsWith('+') ? <ArrowUpRight className="w-4 h-4" /> : stat.change.startsWith('-') ? <ArrowDownRight className="w-4 h-4" /> : null}
                <span>{stat.change}</span>
              </div>
            </div>
            <h3 className="text-slate-500 text-sm font-medium mb-1">{stat.name}</h3>
            <div className="text-2xl font-bold text-slate-800">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col h-[400px]">
        <h2 className="text-lg font-bold text-slate-800 mb-6 shrink-0">سجل النظام (System Logs)</h2>
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 font-mono text-sm">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-600">
            <span className="text-emerald-600 font-bold">[INFO]</span> 10:45 AM - Database backup completed successfully.
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-600">
            <span className="text-blue-600 font-bold">[AUTH]</span> 10:42 AM - Admin login successful (IP: 192.168.1.1).
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-600">
            <span className="text-rose-600 font-bold">[WARN]</span> 10:15 AM - High API latency detected on /transfer endpoint.
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-slate-600">
            <span className="text-emerald-600 font-bold">[INFO]</span> 09:00 AM - System update v2.4.1 deployed.
          </div>
        </div>
      </div>
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      const { data } = await supabase
        .from('app_users')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (data) setUsers(data);
      setIsLoading(false);
    };
    fetchUsers();
  }, []);

  const filtered = users.filter(u => u.full_name.includes(search) || u.account_number.includes(search));

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-slate-800">العملاء النشطين</h2>
        <div className="relative w-full md:w-64">
          <Search className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="بحث بالاسم أو الحساب..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-4 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all outline-none"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead className="bg-slate-50 text-slate-500 text-sm">
            <tr>
              <th className="p-4 font-medium">العميل</th>
              <th className="p-4 font-medium">رقم الحساب</th>
              <th className="p-4 font-medium">تاريخ الانضمام</th>
              <th className="p-4 font-medium">الحالة</th>
              <th className="p-4 font-medium">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">جاري التحميل...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">لا يوجد عملاء مطابقين</td></tr>
            ) : (
              filtered.map(user => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                        {user.full_name.charAt(0)}
                      </div>
                      <span className="font-bold text-slate-800">{user.full_name}</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono text-slate-600" dir="ltr">{user.account_number}</td>
                  <td className="p-4 text-slate-600">{new Date(user.created_at).toLocaleDateString('ar-SA')}</td>
                  <td className="p-4">
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
                      <UserCheck className="w-3 h-3" /> نشط
                    </span>
                  </td>
                  <td className="p-4">
                    <button className="text-blue-600 hover:text-blue-800 text-sm font-bold">كشف حساب</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportsTab() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h3 className="text-slate-500 text-sm font-medium mb-1">إجمالي التحويلات (اليوم)</h3>
          <div className="text-2xl font-bold text-slate-800">2.4M <span className="text-sm text-slate-500 font-normal">ر.س</span></div>
        </div>
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-slate-500 text-sm font-medium mb-1">الكشوفات المصدرة</h3>
          <div className="text-2xl font-bold text-slate-800">1,284</div>
        </div>
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mb-4">
            <Activity className="w-6 h-6" />
          </div>
          <h3 className="text-slate-500 text-sm font-medium mb-1">العمليات المرفوضة</h3>
          <div className="text-2xl font-bold text-slate-800">23</div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center">
        <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-800 mb-2">نظام التقارير المتقدم</h2>
        <p className="text-slate-500 mb-6 max-w-md mx-auto">يمكنك من هنا استخراج تقارير مفصلة عن حركة الأموال، كشوفات حسابات العملاء، والتدقيق المالي.</p>
        <div className="flex justify-center gap-4">
          <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors">
            استخراج تقرير يومي
          </button>
          <button className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors">
            تصدير كشف عام (PDF)
          </button>
        </div>
      </div>
    </div>
  );
}
