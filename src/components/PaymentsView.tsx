import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Droplets, Wifi, Phone, GraduationCap, Car, Plus, X, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useBalances } from '../context/BalanceContext';
import { supabase } from '../lib/supabase';

interface Bill {
  id: number;
  name: string;
  amount: number;
  dueDate: string;
  icon: any;
  color: string;
  bg: string;
}

export default function PaymentsView() {
  const { balances, updateBalance } = useBalances();
  const [bills, setBills] = useState<Bill[]>([
    { id: 1, name: 'الشركة السعودية للكهرباء', amount: 240.50, dueDate: '10 أبريل 2026', icon: Zap, color: 'text-yellow-500', bg: 'bg-yellow-50' },
    { id: 2, name: 'شركة المياه الوطنية', amount: 85.00, dueDate: '12 أبريل 2026', icon: Droplets, color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 3, name: 'STC - انترنت منزلي', amount: 299.00, dueDate: '15 أبريل 2026', icon: Wifi, color: 'text-purple-500', bg: 'bg-purple-50' },
    { id: 4, name: 'موبايلي - جوال', amount: 150.00, dueDate: '18 أبريل 2026', icon: Phone, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  ]);

  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const categories = [
    { name: 'اتصالات', icon: Phone },
    { name: 'خدمات عامة', icon: Zap },
    { name: 'تعليم', icon: GraduationCap },
    { name: 'مرور', icon: Car },
  ];

  const handlePayClick = (bill: Bill) => {
    setSelectedBill(bill);
    setPaymentSuccess(false);
    setErrorMsg('');
  };

  const confirmPayment = async () => {
    if (!selectedBill) return;
    
    if (selectedBill.amount > balances.SAR) {
      setErrorMsg('الرصيد غير كافٍ لسداد هذه الفاتورة');
      return;
    }

    setIsPaying(true);
    setErrorMsg('');
    
    try {
      // Record transaction
      const { error } = await supabase.from('transactions').insert([
        {
          title: `سداد فاتورة ${selectedBill.name}`,
          amount: -Math.abs(selectedBill.amount),
          type: 'expense'
        }
      ]);

      if (error) {
        console.error('Error inserting transaction:', error);
      }

      // Deduct balance
      updateBalance('SAR', -selectedBill.amount);

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setIsPaying(false);
      setPaymentSuccess(true);
      
      // Remove paid bill after a delay
      setTimeout(() => {
        setBills(bills.filter(b => b.id !== selectedBill.id));
        setSelectedBill(null);
        setPaymentSuccess(false);
      }, 2000);
    } catch (err) {
      console.error('Payment failed:', err);
      setErrorMsg('فشلت عملية السداد. يرجى المحاولة مرة أخرى.');
      setIsPaying(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto pb-24 md:pb-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">سداد الفواتير</h1>
        <button className="flex items-center gap-2 text-blue-600 font-medium hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors">
          <Plus className="w-5 h-5" />
          <span>إضافة فاتورة</span>
        </button>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {categories.map((cat) => (
          <button key={cat.name} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center gap-3 hover:border-blue-500 transition-colors group">
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
              <cat.icon className="w-6 h-6 text-slate-600 group-hover:text-blue-600" />
            </div>
            <span className="font-medium text-slate-700">{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Pending Bills */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
        <h2 className="text-lg font-bold text-slate-800 mb-6">الفواتير المستحقة</h2>
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {bills.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-8 text-slate-500"
              >
                لا توجد فواتير مستحقة
              </motion.div>
            ) : (
              bills.map((bill) => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, height: 0, padding: 0, margin: 0, overflow: 'hidden' }}
                  transition={{ duration: 0.2 }}
                  key={bill.id} 
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-100 rounded-2xl hover:bg-slate-50 transition-colors gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${bill.bg} ${bill.color}`}>
                      <bill.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{bill.name}</h3>
                      <p className="text-sm text-slate-500">تستحق في: {bill.dueDate}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    <div className="text-left">
                      <div className="font-bold text-xl text-slate-800">{bill.amount.toFixed(2)}</div>
                      <div className="text-xs text-slate-500">ر.س</div>
                    </div>
                    <motion.button 
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePayClick(bill)}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-medium transition-colors"
                    >
                      سداد
                    </motion.button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {selectedBill && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isPaying && !paymentSuccess && setSelectedBill(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              {paymentSuccess ? (
                <div className="p-8 text-center flex flex-col items-center">
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">تم السداد بنجاح</h3>
                  <p className="text-slate-500">تم سداد فاتورة {selectedBill.name}</p>
                </div>
              ) : (
                <>
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-800">تأكيد السداد</h3>
                    <button 
                      onClick={() => setSelectedBill(null)}
                      disabled={isPaying}
                      className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                  <div className="p-6">
                    {errorMsg && (
                      <div className="mb-6 bg-rose-50 text-rose-600 p-3 rounded-xl text-sm font-medium border border-rose-100 flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}
                    <div className="bg-slate-50 rounded-2xl p-4 mb-6">
                      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-200">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selectedBill.bg} ${selectedBill.color}`}>
                          <selectedBill.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">المفوتر</p>
                          <p className="font-bold text-slate-800">{selectedBill.name}</p>
                        </div>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-500 text-sm">تاريخ الاستحقاق</span>
                        <span className="font-medium text-slate-800">{selectedBill.dueDate}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500 text-sm">المبلغ المطلوب</span>
                        <span className="font-bold text-lg text-slate-800" dir="ltr">{selectedBill.amount.toFixed(2)} ر.س</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-3">
                      <button 
                        onClick={() => setSelectedBill(null)}
                        disabled={isPaying}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
                      >
                        إلغاء
                      </button>
                      <button 
                        onClick={confirmPayment}
                        disabled={isPaying}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                      >
                        {isPaying ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>جاري السداد...</span>
                          </>
                        ) : (
                          <span>تأكيد السداد</span>
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
