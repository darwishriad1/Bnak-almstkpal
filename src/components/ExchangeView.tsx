import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowDownUp, CheckCircle2, Loader2, AlertCircle, ChevronDown, 
  RefreshCw, X, Search, Bell, Moon, Sun, Eye, EyeOff, Wallet, TrendingUp, ArrowRightLeft
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useBalances } from '../context/BalanceContext';

type Currency = 'YER' | 'USD' | 'SAR' | 'EUR' | 'AED' | 'EGP';

const CURRENCIES: Record<Currency, { name: string, flag: string }> = {
  SAR: { name: 'ريال سعودي', flag: '🇸🇦' },
  USD: { name: 'دولار أمريكي', flag: '🇺🇸' },
  YER: { name: 'ريال يمني', flag: '🇾🇪' },
  EUR: { name: 'يورو', flag: '🇪🇺' },
  AED: { name: 'درهم إماراتي', flag: '🇦🇪' },
  EGP: { name: 'جنيه مصري', flag: '🇪🇬' }
};

export default function ExchangeView({ userName }: { userName?: string }) {
  const { balances, updateBalance } = useBalances();
  
  const [exchangeRates, setExchangeRates] = useState<Record<Currency, number>>({
    YER: 1,
    USD: 530,
    SAR: 141,
    EUR: 580,
    AED: 144,
    EGP: 11
  });

  const [fromCurrency, setFromCurrency] = useState<Currency>('SAR');
  const [toCurrency, setToCurrency] = useState<Currency>('USD');
  const [amount, setAmount] = useState('');
  const [isExchanging, setIsExchanging] = useState(false);
  const [showPicker, setShowPicker] = useState<'from' | 'to' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const { data, error } = await supabase
          .from('settings')
          .select('*')
          .eq('key', 'exchange_rates')
          .single();
        
        if (!error && data && data.value) {
          setExchangeRates(prev => ({ ...prev, ...data.value }));
        }
      } catch (err) {
        console.error('Error fetching rates:', err);
      }
    };

    const fetchTransactions = async () => {
      try {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .like('title', '%مصارفة%')
          .order('created_at', { ascending: false })
          .limit(5);

        if (!error && data) {
          const formattedTxs = data.map(t => {
            // Extract currencies from title "مصارفة من SAR إلى USD"
            const match = t.title.match(/من ([A-Z]{3}) إلى ([A-Z]{3})/);
            return {
              id: t.id,
              from: match ? match[1] : 'UNK',
              to: match ? match[2] : 'UNK',
              amount: Math.abs(t.amount),
              date: t.created_at,
              status: 'completed'
            };
          });
          setTransactions(formattedTxs);
        }
      } catch (err) {
        console.error('Error fetching transactions:', err);
      }
    };

    fetchRates();
    fetchTransactions();
  }, []);

  const getConvertedAmount = (val: string) => {
    const numVal = Number(val);
    if (isNaN(numVal) || numVal <= 0) return '0.00';
    const rate = exchangeRates[fromCurrency] / exchangeRates[toCurrency];
    if (isNaN(rate) || !isFinite(rate)) return '0.00';
    return (numVal * rate).toFixed(2);
  };

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setAmount('');
    setErrorMsg('');
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setAmount(val.toFixed(2));
  };

  const handleExchange = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('الرجاء إدخال مبلغ صحيح');
      return;
    }
    if (numAmount > balances[fromCurrency]) {
      setErrorMsg('الرصيد غير كافٍ');
      return;
    }

    setIsExchanging(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    const convertedAmountStr = getConvertedAmount(amount);
    const convertedAmount = Number(convertedAmountStr);
    
    if (isNaN(convertedAmount)) {
      setErrorMsg('خطأ في حساب المبلغ المحول');
      setIsExchanging(false);
      return;
    }

    updateBalance(fromCurrency, -numAmount);
    updateBalance(toCurrency, convertedAmount);

    const newTx = {
      id: Date.now(),
      from: fromCurrency,
      to: toCurrency,
      amount: numAmount,
      convertedAmount: convertedAmount,
      date: new Date().toISOString(),
      status: 'completed'
    };
    setTransactions(prev => [newTx, ...prev]);

    try {
      await supabase.from('transactions').insert([
        {
          title: `مصارفة من ${fromCurrency} إلى ${toCurrency}`,
          amount: -numAmount,
          type: 'expense'
        }
      ]);
    } catch (txErr) {
      console.error('Error recording transaction:', txErr);
    }

    setSuccessMsg(`تم تحويل ${numAmount} ${fromCurrency} إلى ${convertedAmount} ${toCurrency}`);
    setAmount('');
    setIsExchanging(false);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const refreshRates = async () => {
    setIsRefreshing(true);
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('key', 'exchange_rates')
        .single();
      
      if (!error && data && data.value) {
        setExchangeRates(prev => ({ ...prev, ...data.value }));
        setSuccessMsg('تم تحديث أسعار الصرف بنجاح');
      } else {
        setErrorMsg('تعذر تحديث أسعار الصرف');
      }
    } catch (err) {
      console.error('Error fetching rates:', err);
      setErrorMsg('حدث خطأ أثناء التحديث');
    } finally {
      setIsRefreshing(false);
      setTimeout(() => {
        setSuccessMsg('');
        setErrorMsg('');
      }, 3000);
    }
  };

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
  };

  const totalBalanceInBase = useMemo(() => {
    let total = 0;
    const baseCurrency = 'SAR';
    for (const code in balances) {
      const cur = code as Currency;
      if (exchangeRates[cur]) {
        // Convert everything to YER first, then to SAR
        const inYER = balances[cur] * exchangeRates[cur];
        const inBase = inYER / exchangeRates[baseCurrency];
        total += inBase;
      }
    }
    return total;
  }, [balances, exchangeRates]);

  const quickCurrencies = [
    { from: 'SAR', to: 'USD' },
    { from: 'USD', to: 'EUR' },
    { from: 'SAR', to: 'AED' },
    { from: 'SAR', to: 'YER' }
  ] as const;

  const filteredCurrencies = (Object.keys(CURRENCIES) as Currency[]).filter(c => 
    c.toLowerCase().includes(searchQuery.toLowerCase()) || 
    CURRENCIES[c].name.includes(searchQuery)
  );

  const currentRate = exchangeRates[fromCurrency] / exchangeRates[toCurrency];

  return (
    <div className={`min-h-screen pb-24 md:pb-6 transition-colors duration-300 ${isDarkMode ? 'bg-[#0f172a]' : 'bg-[#f5f7fb]'}`} dir="rtl">
      <div className="max-w-md mx-auto px-4 py-4">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 border-2 border-white shadow-md overflow-hidden">
              <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${userName || 'User'}`} alt="Avatar" className="w-full h-full object-cover p-1" />
            </div>
            <div>
              <p className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>مرحباً،</p>
              <h2 className={`font-black text-lg leading-tight ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{userName || 'مستخدم'}</h2>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`w-10 h-10 rounded-full backdrop-blur-sm shadow-sm flex items-center justify-center border transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white/70 border-white/50 text-slate-600'}`}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button className={`w-10 h-10 rounded-full backdrop-blur-sm shadow-sm flex items-center justify-center border relative transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white/70 border-white/50 text-slate-600'}`}>
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </div>

        {/* Toast Messages */}
        <AnimatePresence>
          {successMsg && (
            <motion.div 
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 50, x: '-50%' }}
              className="fixed bottom-24 left-1/2 z-[100] bg-emerald-500 text-white px-6 py-3 rounded-full font-bold shadow-lg whitespace-nowrap"
            >
              {successMsg}
            </motion.div>
          )}
          {errorMsg && (
            <motion.div 
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 50, x: '-50%' }}
              className="fixed bottom-24 left-1/2 z-[100] bg-rose-500 text-white px-6 py-3 rounded-full font-bold shadow-lg whitespace-nowrap"
            >
              {errorMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Balance Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 mb-6 shadow-xl shadow-slate-900/10">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2 text-white/70">
              <Wallet className="w-4 h-4" />
              <span className="text-xs font-bold tracking-wider">الرصيد الكلي (تقريبي)</span>
            </div>
            <button onClick={() => setBalanceVisible(!balanceVisible)} className="text-white/70 hover:text-white transition-colors">
              {balanceVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>
          <div className="mt-2 relative z-10">
            <span className="text-3xl font-black text-white tracking-tight ltr inline-block" dir="ltr">
              {balanceVisible ? formatMoney(totalBalanceInBase) : '••••••••'}
            </span>
            <span className="text-sm font-bold text-white/60 mr-2">SAR</span>
          </div>
          <div className="flex mt-4 gap-3 overflow-x-auto hide-scrollbar relative z-10 pb-1">
            {(Object.keys(balances) as Currency[]).map(code => {
              if (balances[code] === 0) return null;
              const name = CURRENCIES[code].name;
              const shortName = name.length > 8 ? name.substring(0, 6) + '..' : name;
              return (
                <div key={code} className="flex-1 min-w-[80px] bg-white/10 backdrop-blur-sm rounded-xl p-2 border border-white/5">
                  <p className="text-[10px] text-white/50 font-bold">{shortName}</p>
                  <p className="font-black text-white text-sm ltr" dir="ltr">{balanceVisible ? formatMoney(balances[code]) : '••••'}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>التحويلات السريعة</h3>
            <button className="text-xs font-bold text-slate-400">عرض الكل</button>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
            {quickCurrencies.map((qc, idx) => {
              const rate = exchangeRates[qc.to] / exchangeRates[qc.from];
              return (
                <button 
                  key={idx}
                  onClick={() => {
                    setFromCurrency(qc.from);
                    setToCurrency(qc.to);
                    setAmount('');
                  }}
                  className={`flex-shrink-0 rounded-2xl px-4 py-3 shadow-sm border flex items-center gap-3 active:scale-95 transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-100 text-slate-800'}`}
                >
                  <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-white font-black text-xs">
                    {CURRENCIES[qc.from].flag}
                  </div>
                  <div className="text-right">
                    <p className="font-black text-sm">{qc.from} → {qc.to}</p>
                    <p className="text-[10px] text-slate-400 font-bold">سعر اليوم {rate.toFixed(4)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Exchange Card */}
        <div className={`rounded-3xl p-5 shadow-xl border mb-6 transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-700 shadow-slate-900/50' : 'bg-white border-slate-100 shadow-slate-200/50'}`}>
          
          {/* From */}
          <div className="mb-2">
            <div className="flex justify-between items-center mb-1 px-1">
              <span className="text-xs font-black text-slate-400 uppercase">من</span>
              <span className="text-xs font-medium text-slate-400">الرصيد: {formatMoney(balances[fromCurrency])} {fromCurrency}</span>
            </div>
            <div className={`rounded-2xl p-4 border ${isDarkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50/80 border-slate-100'}`}>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowPicker('from')}
                  className={`flex items-center gap-2 shadow-sm rounded-xl px-3 py-2.5 border min-w-[120px] transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-600 hover:bg-slate-700 text-white' : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-800'}`}
                >
                  <span className="text-xl">{CURRENCIES[fromCurrency].flag}</span>
                  <span className="font-black text-lg">{fromCurrency}</span>
                  <ChevronDown className="w-4 h-4 text-slate-400 mr-auto" />
                </button>
                <div className="flex-1">
                  <input 
                    type="number" 
                    inputMode="decimal" 
                    placeholder="0.00" 
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={`w-full bg-transparent text-2xl font-black text-right outline-none ltr ${isDarkMode ? 'text-white placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-300'}`} 
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Swap */}
          <div className="flex justify-center -my-3 relative z-10">
            <button 
              onClick={handleSwap}
              className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg border-4 transition-all hover:scale-110 active:scale-90 ${isDarkMode ? 'bg-slate-700 text-white border-slate-800' : 'bg-slate-900 text-white border-white'}`}
            >
              <ArrowDownUp className="w-5 h-5" />
            </button>
          </div>

          {/* To */}
          <div className="mt-2">
            <div className="flex justify-between items-center mb-1 px-1">
              <span className="text-xs font-black text-slate-400 uppercase">إلى</span>
              <span className="text-xs font-medium text-slate-400">الرصيد: {formatMoney(balances[toCurrency])} {toCurrency}</span>
            </div>
            <div className={`rounded-2xl p-4 border ${isDarkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50/80 border-slate-100'}`}>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowPicker('to')}
                  className={`flex items-center gap-2 shadow-sm rounded-xl px-3 py-2.5 border min-w-[120px] transition-colors ${isDarkMode ? 'bg-slate-800 border-slate-600 hover:bg-slate-700 text-white' : 'bg-white border-slate-100 hover:bg-slate-50 text-slate-800'}`}
                >
                  <span className="text-xl">{CURRENCIES[toCurrency].flag}</span>
                  <span className="font-black text-lg">{toCurrency}</span>
                  <ChevronDown className="w-4 h-4 text-slate-400 mr-auto" />
                </button>
                <div className="flex-1 text-right">
                  <div className={`text-2xl font-black ltr ${isDarkMode ? 'text-white' : 'text-slate-800'}`} dir="ltr">
                    {getConvertedAmount(amount)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Rate */}
          <div className="mt-5 flex items-center gap-3">
            <div className={`flex-1 rounded-2xl p-3 border ${isDarkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-black text-slate-500">سعر الصرف</span>
                </div>
                <span className={`font-black text-sm ltr ${isDarkMode ? 'text-white' : 'text-slate-800'}`} dir="ltr">
                  1 {fromCurrency} = {currentRate.toFixed(4)} {toCurrency}
                </span>
              </div>
              <div className="mt-2 h-10 w-full">
                {/* Simple SVG Sparkline instead of Chart.js */}
                <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="w-full h-full">
                  <path 
                    d="M0,20 Q10,15 20,25 T40,10 T60,20 T80,5 T100,15" 
                    fill="none" 
                    stroke="#10b981" 
                    strokeWidth="2" 
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
            </div>
            <button 
              onClick={refreshRates}
              disabled={isRefreshing}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${isDarkMode ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Slider */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
              <span>النسبة من الرصيد</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${isDarkMode ? 'bg-slate-700 text-white' : 'bg-slate-900 text-white'}`}>
                {balances[fromCurrency] > 0 ? Math.round((Number(amount) / balances[fromCurrency]) * 100) || 0 : 0}%
              </span>
            </div>
            <input 
              type="range" 
              min="0" 
              max={balances[fromCurrency]} 
              value={Number(amount) || 0} 
              onChange={handleSliderChange}
              className={`w-full accent-slate-900 ${isDarkMode ? 'accent-emerald-500' : ''}`} 
            />
          </div>

          {/* Convert Button */}
          <button 
            onClick={handleExchange}
            disabled={isExchanging || !amount || Number(amount) <= 0}
            className={`w-full mt-6 font-black py-4 rounded-2xl flex items-center justify-center gap-3 text-lg shadow-lg transition-all active:scale-[0.98] disabled:opacity-70 ${isDarkMode ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/20' : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20'}`}
          >
            {isExchanging ? (
              <>
                <span>جاري التنفيذ...</span>
                <Loader2 className="w-5 h-5 animate-spin" />
              </>
            ) : (
              <>
                <span>تحويل الآن</span>
                <ArrowRightLeft className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

        {/* Transactions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>آخر العمليات</h3>
            <button className="text-xs font-bold text-slate-400">عرض الكل</button>
          </div>
          <div className="space-y-2">
            {transactions.length === 0 ? (
              <div className="text-center text-slate-400 py-4">لا توجد معاملات</div>
            ) : (
              transactions.slice(0, 5).map(t => (
                <div key={t.id} className={`p-4 rounded-2xl shadow-sm border flex items-center justify-between ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <ArrowRightLeft className="w-5 h-5" />
                    </div>
                    <div>
                      <p className={`font-black text-sm ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{t.from} → {t.to}</p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(t.date).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-black ltr ${isDarkMode ? 'text-white' : 'text-slate-800'}`} dir="ltr">{formatMoney(t.amount)} {t.from}</p>
                    <p className="text-[10px] text-emerald-500 font-bold">مكتملة</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Currency Picker Sheet */}
      <AnimatePresence>
        {showPicker && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPicker(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`relative w-full max-w-md mx-auto rounded-t-[2rem] p-5 shadow-2xl ${isDarkMode ? 'bg-slate-800' : 'bg-white'}`}
            >
              <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4"></div>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>اختر العملة</h3>
                <button onClick={() => setShowPicker(null)} className={`w-10 h-10 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-500'}`}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative mb-4">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="ابحث عن عملة..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full border rounded-xl py-3 pr-10 pl-4 text-sm outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:border-slate-500' : 'bg-slate-50 border-slate-100 text-slate-900 focus:border-slate-300'}`}
                />
              </div>
              <div className="space-y-1 max-h-80 overflow-y-auto hide-scrollbar">
                {filteredCurrencies.length === 0 ? (
                  <p className="text-center text-slate-400 py-4">لا توجد نتائج</p>
                ) : (
                  filteredCurrencies.map(code => {
                    const isSelected = showPicker === 'from' ? fromCurrency === code : toCurrency === code;
                    return (
                      <button
                        key={code}
                        onClick={() => {
                          if (showPicker === 'from') {
                            if (code === toCurrency) handleSwap();
                            else setFromCurrency(code);
                          } else {
                            if (code === fromCurrency) handleSwap();
                            else setToCurrency(code);
                          }
                          setShowPicker(null);
                          setSearchQuery('');
                        }}
                        className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-colors cursor-pointer ${isSelected ? (isDarkMode ? 'bg-emerald-500 text-white' : 'bg-slate-900 text-white') : (isDarkMode ? 'bg-slate-900/50 hover:bg-slate-700 text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-800')}`}
                      >
                        <span className="text-2xl">{CURRENCIES[code].flag}</span>
                        <div className="flex-1 text-right">
                          <p className="font-black">{code} <span className="text-xs font-normal opacity-70">{CURRENCIES[code].name}</span></p>
                          <p className="text-xs opacity-70">الرصيد: {formatMoney(balances[code] || 0)}</p>
                        </div>
                        {isSelected && <CheckCircle2 className="w-5 h-5" />}
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
