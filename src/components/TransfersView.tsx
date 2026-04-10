import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Send, Users, Building2, Globe, CheckCircle2, Loader2, AlertCircle, UserCheck, Download, RefreshCw, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import Logo from './Logo';
import { useBalances } from '../context/BalanceContext';
import { Receipt } from './Receipt';

export default function TransfersView() {
  const { balances, updateBalance } = useBalances();
  const [amount, setAmount] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferSuccess, setTransferSuccess] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  
  const [recipientDetails, setRecipientDetails] = useState<{ name: string, account: string } | null>(null);
  const [receiptData, setReceiptData] = useState<any>(null);

  const receiptRef = useRef<HTMLDivElement>(null);

  const recentContacts = [
    { id: 1, name: 'سارة أحمد', account: '100200300', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sara' },
    { id: 2, name: 'محمد علي', account: '400500600', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mohamed' },
    { id: 3, name: 'خالد عمر', account: '700800900', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Khaled' },
    { id: 4, name: 'نورة فهد', account: '111222333', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Noura' },
  ];

  const handleVerifyRecipient = async () => {
    setErrorMsg('');
    const rawAmount = amount.replace(/,/g, '');
    if (!rawAmount || isNaN(Number(rawAmount)) || Number(rawAmount) <= 0) {
      setErrorMsg('الرجاء إدخال مبلغ صحيح');
      return;
    }
    if (Number(rawAmount) > balances.SAR) {
      setErrorMsg('الرصيد غير كافٍ لإتمام هذه العملية');
      return;
    }
    if (!recipientInput) {
      setErrorMsg('الرجاء إدخال رقم الحساب');
      return;
    }

    setIsVerifying(true);

    try {
      const recentMatch = recentContacts.find(c => c.account === recipientInput || c.name === recipientInput);
      if (recentMatch) {
        setRecipientDetails({ name: recentMatch.name, account: recentMatch.account });
        setIsVerifying(false);
        return;
      }

      const { data, error } = await supabase
        .from('app_users')
        .select('full_name, account_number')
        .eq('account_number', recipientInput)
        .single();

      if (error || !data) {
        setErrorMsg('لم يتم العثور على حساب بهذا الرقم. يرجى التأكد من رقم الحساب.');
      } else {
        setRecipientDetails({ name: data.full_name, account: data.account_number });
      }
    } catch (err) {
      console.error('Verification error:', err);
      setErrorMsg('حدث خطأ أثناء التحقق من الحساب.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleInitiateTransfer = () => {
    const rawAmount = amount.replace(/,/g, '');
    const numAmount = Number(rawAmount);

    if (numAmount > balances.SAR) {
      setErrorMsg('الرصيد غير كافٍ لإتمام هذه العملية');
      return;
    }
    
    setShowConfirmation(true);
  };

  const executeTransfer = async () => {
    setIsTransferring(true);
    const rawAmount = amount.replace(/,/g, '');
    const numAmount = Number(rawAmount);

    try {
      const { error } = await supabase.from('transactions').insert([
        {
          title: `تحويل إلى ${recipientDetails?.name}`,
          amount: -Math.abs(numAmount),
          type: 'expense'
        }
      ]);

      if (error) {
        console.error('Error inserting transaction:', error);
      }

      // Deduct balance
      updateBalance('SAR', -numAmount);

      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const transactionRef = Math.floor(Math.random() * 10000000000).toString();
      const date = new Date().toLocaleString('ar-SA', { dateStyle: 'full', timeStyle: 'short' });
      
      setReceiptData({
        ref: transactionRef,
        date: date,
        amount: numAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        currency: 'SAR',
        recipient: recipientDetails?.name,
        account: recipientDetails?.account
      });

      setTransferSuccess(true);
      setShowConfirmation(false);

    } catch (error) {
      console.error('Transfer failed:', error);
      setErrorMsg('فشلت عملية التحويل. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^\d.]/g, '');
    const parts = val.split('.');
    if (parts.length > 2) {
      val = parts[0] + '.' + parts.slice(1).join('');
    }
    if (parts.length === 2 && parts[1].length > 2) {
      val = parts[0] + '.' + parts[1].slice(0, 2);
    }
    if (val) {
      const formattedParts = val.split('.');
      formattedParts[0] = formattedParts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      setAmount(formattedParts.join('.'));
    } else {
      setAmount('');
    }
    setRecipientDetails(null);
  };

  const handleAmountBlur = () => {
    if (amount) {
      const rawValue = amount.replace(/,/g, '');
      const num = parseFloat(rawValue);
      if (!isNaN(num)) {
        const formatted = num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        setAmount(formatted);
      }
    }
  };

  const resetTransfer = () => {
    setTransferSuccess(false);
    setShowConfirmation(false);
    setAmount('');
    setRecipientInput('');
    setRecipientDetails(null);
    setReceiptData(null);
  };

  const downloadReceipt = async () => {
    if (!receiptRef.current) return;
    setIsDownloading(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false
      });
      
      const dataUrl = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`سند_تحويل_${receiptData.ref}.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF', err);
      setErrorMsg('عذراً، فشل إنشاء ملف PDF. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 max-w-4xl mx-auto"
    >
      <h1 className="text-2xl font-bold text-slate-800 mb-6">تحويل الأموال</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Transfer Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 relative overflow-hidden min-h-[450px] flex flex-col">
            
            <AnimatePresence>
              {transferSuccess && receiptData && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="absolute inset-0 bg-slate-50 z-30 flex flex-col items-center justify-start p-6 overflow-y-auto"
                >
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shrink-0">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 mb-6">تم التحويل بنجاح!</h2>
                  
                  {/* Receipt Ticket to Capture */}
                  <div className="mb-6 w-full flex justify-center">
                    <Receipt ref={receiptRef} data={receiptData} />
                  </div>

                  <div className="flex gap-3 w-full max-w-sm shrink-0 pb-6">
                    <button 
                      onClick={downloadReceipt}
                      disabled={isDownloading}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-70"
                    >
                      {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                      <span>{isDownloading ? 'جاري التحميل...' : 'تحميل السند'}</span>
                    </button>
                    <button 
                      onClick={resetTransfer}
                      className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
                    >
                      <RefreshCw className="w-5 h-5" />
                      <span>تحويل جديد</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex-1">
              {errorMsg && (
                <div className="mb-6 bg-red-50 text-red-600 p-3 rounded-xl text-sm font-medium border border-red-100 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <h2 className="text-lg font-bold text-slate-800 mb-4">المبلغ</h2>
              <div className="relative mb-6">
                <input 
                  type="text" 
                  inputMode="decimal"
                  value={amount || ''}
                  onChange={handleAmountChange}
                  onBlur={handleAmountBlur}
                  placeholder="0.00"
                  className="w-full text-4xl font-bold text-center py-8 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-amber-500 focus:bg-white transition-all outline-none"
                  dir="ltr"
                  disabled={isVerifying || isTransferring}
                />
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-xl text-slate-400 font-bold">ر.س</span>
              </div>

              <h2 className="text-lg font-bold text-slate-800 mb-4">المستفيد</h2>
              <div className="relative mb-6">
                <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text" 
                  value={recipientInput}
                  onChange={(e) => {
                    setRecipientInput(e.target.value);
                    setRecipientDetails(null);
                    setErrorMsg('');
                  }}
                  placeholder="رقم الحساب..." 
                  className="w-full pl-4 pr-12 py-4 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-amber-500 transition-all outline-none"
                  disabled={isVerifying || isTransferring}
                />
              </div>

              <AnimatePresence>
                {recipientDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, marginTop: 0, scale: 0.95 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 24, scale: 1 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0, scale: 0.95 }}
                    transition={{ type: "spring", bounce: 0.4, duration: 0.5 }}
                    className="overflow-hidden origin-top"
                  >
                    <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 flex items-center gap-4">
                      <motion.div 
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", delay: 0.1, duration: 0.6 }}
                        className="w-12 h-12 bg-emerald-200 text-emerald-700 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
                      >
                        {recipientDetails.name.charAt(0)}
                      </motion.div>
                      <div>
                        <motion.p 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 }}
                          className="text-xs text-emerald-600 font-bold mb-0.5 flex items-center gap-1"
                        >
                          <UserCheck className="w-3 h-3" />
                          تم التحقق من المستفيد
                        </motion.p>
                        <motion.p 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 }}
                          className="font-bold text-slate-800"
                        >
                          {recipientDetails.name}
                        </motion.p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {!recipientDetails ? (
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleVerifyRecipient}
                disabled={isVerifying || !amount || !recipientInput}
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-6"
              >
                {isVerifying ? (
                  <>
                    <span>جاري التحقق...</span>
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </>
                ) : (
                  <>
                    <span>التحقق من بيانات المستفيد</span>
                    <Search className="w-5 h-5" />
                  </>
                )}
              </motion.button>
            ) : (
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleInitiateTransfer}
                disabled={isTransferring}
                className="w-full bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 text-slate-900 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors mt-6 shadow-lg shadow-amber-500/20"
              >
                <span>تأكيد وإرسال الحوالة</span>
                <Send className="w-5 h-5" />
              </motion.button>
            )}
          </div>
        </div>

        {/* Sidebar Options */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">جهات اتصال حديثة</h2>
            <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
              {recentContacts.map((contact) => (
                <button 
                  key={contact.id} 
                  onClick={() => {
                    setRecipientInput(contact.account);
                    setRecipientDetails(null);
                    setErrorMsg('');
                  }}
                  className="flex flex-col items-center gap-2 min-w-[72px]"
                >
                  <div className="w-14 h-14 rounded-full bg-slate-100 p-1 border-2 border-transparent hover:border-amber-500 transition-colors">
                    <img src={contact.avatar} alt={contact.name} className="w-full h-full rounded-full" />
                  </div>
                  <span className="text-xs font-medium text-slate-600 text-center">{contact.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
            <h2 className="text-lg font-bold text-slate-800 mb-4">أنواع التحويل</h2>
            <div className="space-y-3">
              {[
                { name: 'تحويل محلي', icon: Building2, desc: 'بنوك داخل المملكة' },
                { name: 'تحويل دولي', icon: Globe, desc: 'حوالات دولية سريعة' },
                { name: 'تحويل لمستفيد', icon: Users, desc: 'مستفيدين محفوظين' },
              ].map((type) => (
                <button key={type.name} className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors text-right border border-transparent hover:border-slate-200">
                  <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <type.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-800">{type.name}</div>
                    <div className="text-xs text-slate-500">{type.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}} />

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirmation && recipientDetails && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isTransferring && setShowConfirmation(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-800">تأكيد التحويل</h3>
                <button 
                  onClick={() => setShowConfirmation(false)}
                  disabled={isTransferring}
                  className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 mb-6">
                  <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-200">
                    <div className="w-10 h-10 bg-emerald-200 text-emerald-700 rounded-full flex items-center justify-center text-lg font-bold shrink-0">
                      {recipientDetails.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">المستفيد</p>
                      <p className="font-bold text-slate-800">{recipientDetails.name}</p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-slate-500 text-sm">رقم الحساب</span>
                    <span className="font-medium text-slate-800 font-mono">{recipientDetails.account}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 text-sm">المبلغ</span>
                    <span className="font-bold text-lg text-slate-800" dir="ltr">{amount} ر.س</span>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <button 
                    onClick={() => setShowConfirmation(false)}
                    disabled={isTransferring}
                    className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
                  >
                    إلغاء
                  </button>
                  <button 
                    onClick={executeTransfer}
                    disabled={isTransferring}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isTransferring ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>جاري التحويل...</span>
                      </>
                    ) : (
                      <span>تأكيد نهائي</span>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
